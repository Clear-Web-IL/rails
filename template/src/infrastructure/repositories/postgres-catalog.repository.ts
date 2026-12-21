import { eq } from "drizzle-orm";
import type {
  CatalogRepository,
  ServiceUpdate,
} from "../../application/repositories/catalog.repository.interface";
import {
  namedService,
  serviceDuration,
} from "../../entities/models/service";
import { namedWorker, type Hours } from "../../entities/models/schedule";
import type { Database } from "../db/connection";
import { business, services, workerHours, workers } from "../db/schema";

export class PostgresCatalog implements CatalogRepository {
  constructor(private readonly database: Database) {}

  async timeZone() {
    const [row] = await this.database.db
      .select()
      .from(business)
      .where(eq(business.id, "default"));
    if (!row) throw new Error("Business time zone is not configured.");
    return row.timeZone;
  }

  async listServices() {
    const rows = await this.database.db.select().from(services);
    return rows
      .map((row) => namedService(row.id, row.name, row.durationMinutes))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async listWorkers() {
    const rows = await this.database.db.select().from(workers);
    const listed = [];
    for (const row of rows.sort((a, b) => a.id.localeCompare(b.id))) {
      const worker = await this.getWorker(row.id);
      if (worker) listed.push(worker);
    }
    return listed;
  }

  async getService(id: string) {
    const [row] = await this.database.db
      .select()
      .from(services)
      .where(eq(services.id, id));
    return row
      ? namedService(row.id, row.name, row.durationMinutes)
      : null;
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
    );
  }

  async updateService(id: string, update: ServiceUpdate) {
    const current = await this.getService(id);
    if (!current) return null;
    const updated = namedService(
      current.id,
      update.name ?? current.name,
      update.durationMinutes ?? current.durationMinutes,
    );
    const [row] = await this.database.db
      .update(services)
      .set({
        name: updated.name,
        durationMinutes: updated.durationMinutes,
      })
      .where(eq(services.id, id))
      .returning();
    return row ? namedService(row.id, row.name, row.durationMinutes) : null;
  }

  async updateServiceDuration(id: string, durationMinutes: number) {
    return this.updateService(id, {
      durationMinutes: serviceDuration(durationMinutes),
    });
  }

  async replaceWorkerHours(id: string, hours: readonly Hours[]) {
    const current = await this.getWorker(id);
    if (!current) return null;
    const updated = namedWorker(current.id, current.name, hours);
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
