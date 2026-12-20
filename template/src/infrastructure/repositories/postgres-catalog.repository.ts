import { eq } from "drizzle-orm";
import type { CatalogRepository } from "../../application/repositories/catalog.repository.interface";
import { namedService, serviceDuration } from "../../entities/models/service";
import { namedWorker } from "../../entities/models/schedule";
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

  async updateServiceDuration(id: string, durationMinutes: number) {
    const duration = serviceDuration(durationMinutes);
    const [row] = await this.database.db
      .update(services)
      .set({ durationMinutes: duration })
      .where(eq(services.id, id))
      .returning();
    return row ? namedService(row.id, row.name, row.durationMinutes) : null;
  }
}
