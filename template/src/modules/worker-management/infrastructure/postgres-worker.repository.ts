import { eq } from "drizzle-orm";
import type { Database } from "@/src/core/database";
import type {
  WorkerRepository,
  WorkerUpdate,
} from "@/src/modules/worker-management/application/repositories/worker.repository.interface";
import {
  applyWorkerUpdate,
  namedWorker,
  type Hours,
} from "@/src/modules/worker-management/entities/hours";
import { workerHours, workers } from "@/src/modules/worker-management/infrastructure/schema";

export class PostgresWorkers implements WorkerRepository {
  constructor(private readonly database: Database) {}

  async listWorkers() {
    const rows = await this.database.db.select().from(workers);
    const listed = [];
    for (const row of rows.sort((a, b) => a.id.localeCompare(b.id))) {
      const worker = await this.getWorker(row.id);
      if (worker) listed.push(worker);
    }
    return listed;
  }

  async getWorker(id: string) {
    const [row] = await this.database.db
      .select()
      .from(workers)
      .where(eq(workers.id, id));
    if (!row) return null;
    const hours = await this.database.db
      .select()
      .from(workerHours)
      .where(eq(workerHours.workerId, id));
    return namedWorker(
      row.id,
      row.name,
      hours.map((entry) => ({
        weekday: entry.weekday as 1 | 2 | 3 | 4 | 5 | 6 | 7,
        startMinute: entry.startMinute,
        endMinute: entry.endMinute,
      })),
      { en: row.name, he: row.nameHe ?? "" },
    );
  }

  async updateWorker(id: string, update: WorkerUpdate) {
    const current = await this.getWorker(id);
    if (!current) return null;
    const updated = applyWorkerUpdate(current, update);
    await this.database.db
      .update(workers)
      .set({
        name: updated.name,
        nameHe: updated.names.he,
      })
      .where(eq(workers.id, id));
    return this.getWorker(id);
  }

  async replaceWorkerHours(id: string, hours: readonly Hours[]) {
    const current = await this.getWorker(id);
    if (!current) return null;
    const updated = namedWorker(current.id, current.name, hours, current.names);
    await this.database.db.transaction(async (tx) => {
      await tx.delete(workerHours).where(eq(workerHours.workerId, id));
      if (updated.hours.length === 0) return;
      await tx.insert(workerHours).values(
        updated.hours.map((entry) => ({
          workerId: id,
          weekday: entry.weekday,
          startMinute: entry.startMinute,
          endMinute: entry.endMinute,
        })),
      );
    });
    return this.getWorker(id);
  }
}
