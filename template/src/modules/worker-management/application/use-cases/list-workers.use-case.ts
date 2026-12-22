import type { WorkerRepository } from "../repositories/worker.repository.interface";

export const listWorkers = (workers: WorkerRepository) => async () =>
  workers.listWorkers();

export type ListWorkers = ReturnType<typeof listWorkers>;
