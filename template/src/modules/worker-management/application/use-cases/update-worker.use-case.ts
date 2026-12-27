import {
  Forbidden,
  InvalidBooking,
  UnknownCatalog,
} from "@/src/core/errors";
import { canAdminister, type Principal } from "@/src/modules/authentication/public";
import { applyWorkerUpdate, type WorkerUpdate } from "@/src/modules/worker-management/entities/hours";
import type { WorkerRepository } from "@/src/modules/worker-management/application/repositories/worker.repository.interface";

export const updateWorker =
  (workers: WorkerRepository) =>
  async (principal: Principal, id: string, update: WorkerUpdate) => {
    if (!canAdminister(principal)) throw new Forbidden();
    if (
      update.name === undefined &&
      update.names === undefined &&
      update.phone === undefined &&
      update.image === undefined &&
      update.bio === undefined
    ) {
      throw new InvalidBooking("invalid_worker_update");
    }
    const current = await workers.getWorker(id);
    if (!current) throw new UnknownCatalog();
    try {
      applyWorkerUpdate(current, update);
    } catch (error) {
      if (error instanceof RangeError)
        throw new InvalidBooking("invalid_worker_update");
      throw error;
    }
    const updated = await workers.updateWorker(id, update);
    if (!updated) throw new UnknownCatalog();
    return updated;
  };

export type UpdateWorker = ReturnType<typeof updateWorker>;
