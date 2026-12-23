import type { Hours, Worker, WorkerUpdate } from "@/src/modules/worker-management/entities/hours";

export type { WorkerUpdate };

export interface WorkerRepository {
  listWorkers(): Promise<Worker[]>;
  getWorker(id: string): Promise<Worker | null>;
  updateWorker(id: string, update: WorkerUpdate): Promise<Worker | null>;
  replaceWorkerHours(
    id: string,
    hours: readonly Hours[],
  ): Promise<Worker | null>;
}
