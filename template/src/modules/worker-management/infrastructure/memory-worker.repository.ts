import type { WorkerRepository } from "../application/repositories/worker.repository.interface";
import { namedWorker, type Hours, type Worker } from "../entities/hours";
import { seededWorkers } from "./seed";

export class MemoryWorkers implements WorkerRepository {
  private readonly workers = new Map<string, Worker>(
    seededWorkers.map((worker) => [
      worker.id,
      namedWorker(
        worker.id,
        worker.name,
        worker.hours.map((hours) => ({ ...hours })),
      ),
    ]),
  );

  async listWorkers() {
    return [...this.workers.values()].map((worker) =>
      namedWorker(
        worker.id,
        worker.name,
        worker.hours.map((hours) => ({ ...hours })),
      ),
    );
  }

  async getWorker(id: string) {
    const worker = this.workers.get(id);
    return worker
      ? namedWorker(
          worker.id,
          worker.name,
          worker.hours.map((hours) => ({ ...hours })),
        )
      : null;
  }

  async replaceWorkerHours(id: string, hours: readonly Hours[]) {
    const current = this.workers.get(id);
    if (!current) return null;
    const updated = namedWorker(current.id, current.name, hours);
    this.workers.set(id, updated);
    return namedWorker(
      updated.id,
      updated.name,
      updated.hours.map((entry) => ({ ...entry })),
    );
  }
}
