import type {
  WorkerCreate,
  WorkerRepository,
  WorkerUpdate,
} from "@/src/modules/worker-management/application/repositories/worker.repository.interface";
import {
  applyWorkerUpdate,
  namedWorker,
  type Hours,
  type Worker,
} from "@/src/modules/worker-management/entities/hours";
import { seededWorkers } from "@/src/modules/worker-management/infrastructure/seed";

function copy(worker: Worker): Worker {
  return namedWorker(
    worker.id,
    worker.name,
    worker.hours.map((hours) => ({ ...hours })),
    worker.names,
    worker,
  );
}

export class MemoryWorkers implements WorkerRepository {
  private readonly workers = new Map<string, Worker>(
    seededWorkers.map((worker) => [worker.id, copy(worker)]),
  );

  async listWorkers() {
    return [...this.workers.values()].map(copy);
  }

  async getWorker(id: string) {
    const worker = this.workers.get(id);
    return worker ? copy(worker) : null;
  }

  async createWorker(worker: WorkerCreate) {
    const created = namedWorker(
      worker.id,
      worker.names.en,
      [],
      worker.names,
      worker,
    );
    this.workers.set(created.id, created);
    return copy(created);
  }

  async updateWorker(id: string, update: WorkerUpdate) {
    const current = this.workers.get(id);
    if (!current) return null;
    const updated = applyWorkerUpdate(current, update);
    this.workers.set(id, updated);
    return copy(updated);
  }

  async replaceWorkerHours(id: string, hours: readonly Hours[]) {
    const current = this.workers.get(id);
    if (!current) return null;
    const updated = namedWorker(
      current.id,
      current.name,
      hours,
      current.names,
      current,
    );
    this.workers.set(id, updated);
    return copy(updated);
  }

  async deleteWorker(id: string) {
    return this.workers.delete(id);
  }
}
