import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import {
  createWorkerSchema,
  updateWorkerSchema,
  workerSchema,
  type CreateWorker,
  type Hours,
  type UpdateWorker,
  type Worker,
} from "@/src/entities/models/worker";
import { seededWorkers } from "@/src/infrastructure/seed/catalog.seed";

export class WorkersRepositoryMock implements IWorkersRepository {
  private readonly workers: Map<string, Worker>;

  constructor(workers: Worker[] = seededWorkers) {
    this.workers = new Map(
      workers.map((worker) => [worker.id, workerSchema.parse(worker)]),
    );
  }

  async list(): Promise<Worker[]> {
    return [...this.workers.values()].sort((a, b) => a.id.localeCompare(b.id));
  }

  async getById(id: string): Promise<Worker | null> {
    return this.workers.get(id) ?? null;
  }

  async create(worker: CreateWorker): Promise<Worker> {
    const created = workerSchema.parse({
      ...createWorkerSchema.parse(worker),
      id: crypto.randomUUID(),
      hours: [],
    });
    this.workers.set(created.id, created);
    return created;
  }

  async update(id: string, update: UpdateWorker): Promise<Worker | null> {
    const current = this.workers.get(id);
    if (!current) {
      return null;
    }

    const updated = workerSchema.parse({
      ...current,
      ...updateWorkerSchema.parse(update),
    });
    this.workers.set(id, updated);
    return updated;
  }

  async replaceHours(id: string, hours: Hours[]): Promise<Worker | null> {
    const current = this.workers.get(id);
    if (!current) {
      return null;
    }

    const updated = workerSchema.parse({
      ...current,
      hours,
    });
    this.workers.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.workers.delete(id);
  }
}
