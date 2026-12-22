import {
  Forbidden,
  InvalidBooking,
  UnknownCatalog,
} from "../../../../core/errors";
import { canAdminister, type Principal } from "../../../authentication/public";
import { weeklyHours, type Hours } from "../../entities/hours";
import type { WorkerRepository } from "../repositories/worker.repository.interface";

export const replaceWorkerHours =
  (workers: WorkerRepository) =>
  async (principal: Principal, id: string, hours: readonly Hours[]) => {
    if (!canAdminister(principal)) throw new Forbidden();
    const worker = await workers.getWorker(id);
    if (!worker) throw new UnknownCatalog();
    try {
      weeklyHours(hours);
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking();
      throw error;
    }
    const updated = await workers.replaceWorkerHours(id, hours);
    if (!updated) throw new UnknownCatalog();
    return updated;
  };

export type ReplaceWorkerHours = ReturnType<typeof replaceWorkerHours>;
