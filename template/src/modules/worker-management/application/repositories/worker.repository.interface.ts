import type { Hours, Worker } from "../../entities/hours";

export interface WorkerRepository {
  listWorkers(): Promise<Worker[]>;
  getWorker(id: string): Promise<Worker | null>;
  replaceWorkerHours(
    id: string,
    hours: readonly Hours[],
  ): Promise<Worker | null>;
}
