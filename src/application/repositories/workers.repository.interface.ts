import type {
  CreateWorker,
  Hours,
  UpdateWorker,
  Worker,
} from "@/src/entities/models/worker";

export interface IWorkersRepository {
  list(): Promise<Worker[]>;
  getById(id: string): Promise<Worker | null>;
  create(worker: CreateWorker): Promise<Worker>;
  update(id: string, update: UpdateWorker): Promise<Worker | null>;
  replaceHours(id: string, hours: Hours[]): Promise<Worker | null>;
  delete(id: string): Promise<boolean>;
}
