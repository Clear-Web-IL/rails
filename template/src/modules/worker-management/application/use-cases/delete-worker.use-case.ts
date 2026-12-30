import {
  ChangeRejected,
  Forbidden,
  UnknownCatalog,
} from "@/src/core/errors";
import { canAdminister, type Principal } from "@/src/modules/authentication/public";
import type { AssignmentRepository } from "@/src/modules/worker-management/application/repositories/assignment.repository.interface";
import type {
  WorkerRepository,
  WorkerUsage,
} from "@/src/modules/worker-management/application/repositories/worker.repository.interface";

export const deleteWorker =
  (
    workers: WorkerRepository,
    assignments: AssignmentRepository,
    usage: WorkerUsage,
  ) =>
  async (principal: Principal, id: string) => {
    if (!canAdminister(principal)) throw new Forbidden();
    const current = await workers.getWorker(id);
    if (!current) throw new UnknownCatalog();
    if (await usage.workerInUse(id)) throw new ChangeRejected("catalog_in_use");
    const removed = await workers.deleteWorker(id);
    if (!removed) throw new UnknownCatalog();
    await assignments.removeWorker(id);
    return current;
  };

export type DeleteWorker = ReturnType<typeof deleteWorker>;
