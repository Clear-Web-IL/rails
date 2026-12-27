import type { Hours, Worker, WorkerUpdate } from "@/src/modules/worker-management/entities/hours";

export type { WorkerUpdate };

export type WorkerCreate = {
  readonly id: string;
  readonly names: Worker["names"];
  readonly phone?: string;
  readonly image?: string;
  readonly bio?: string;
};

export interface WorkerUsage {
  workerInUse(id: string): Promise<boolean>;
}

export interface WorkerRepository {
  listWorkers(): Promise<Worker[]>;
  getWorker(id: string): Promise<Worker | null>;
  createWorker(worker: WorkerCreate): Promise<Worker>;
  updateWorker(id: string, update: WorkerUpdate): Promise<Worker | null>;
  replaceWorkerHours(
    id: string,
    hours: readonly Hours[],
  ): Promise<Worker | null>;
  deleteWorker(id: string): Promise<boolean>;
}
