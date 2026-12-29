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

const tueToSat = (startHour: number, endHour: number) =>
  [2, 3, 4, 5, 6].map((weekday) => ({
    weekday: weekday as 2 | 3 | 4 | 5 | 6,
    startMinute: startHour * 60,
    endMinute: endHour * 60,
  }));

const seededWorkers: Worker[] = [
  workerSchema.parse({
    id: "noa",
    accountId: "account-noa",
    serviceIds: ["cut", "style"],
    names: { en: "Noa", he: "נועה" },
    hours: tueToSat(9, 17),
    phone: "",
    image: "",
    bio: "",
  }),
  workerSchema.parse({
    id: "omar",
    accountId: "account-omar",
    serviceIds: ["cut"],
    names: { en: "Omar", he: "עומר" },
    hours: tueToSat(11, 19),
    phone: "",
    image: "",
    bio: "",
  }),
];

export class WorkersRepository implements IWorkersRepository {
  private readonly workers = new Map(
    seededWorkers.map((worker) => [worker.id, workerSchema.parse(worker)]),
  );

  async list(): Promise<Worker[]> {
    return [...this.workers.values()]
      .map((worker) => workerSchema.parse(worker))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async getById(id: string): Promise<Worker | null> {
    const worker = this.workers.get(id);
    return worker ? workerSchema.parse(worker) : null;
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
