import {
  Forbidden,
  InvalidBooking,
  UnknownCatalog,
} from "@/src/core/errors";
import { canAdminister, type Principal } from "@/src/modules/authentication/public";
import { weeklyHours, type Hours } from "@/src/modules/worker-management/entities/hours";
import type { WorkerRepository } from "@/src/modules/worker-management/application/repositories/worker.repository.interface";

export const replaceWorkerHours =
  (workers: WorkerRepository) =>
  async (principal: Principal, id: string, hours: readonly Hours[]) => {
    if (!canAdminister(principal)) throw new Forbidden();
    const worker = await workers.getWorker(id);
    if (!worker) throw new UnknownCatalog();
    try {
      weeklyHours(hours);
    } catch (error) {
      if (error instanceof RangeError)
        throw new InvalidBooking("invalid_working_hours");
      throw error;
    }
    const updated = await workers.replaceWorkerHours(id, hours);
    if (!updated) throw new UnknownCatalog();
    return updated;
  };

export type ReplaceWorkerHours = ReturnType<typeof replaceWorkerHours>;
