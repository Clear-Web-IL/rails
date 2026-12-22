import { eq } from "drizzle-orm";
import type { Database } from "../../../core/database";
import type {
  ServiceRepository,
  ServiceUpdate,
} from "../application/repositories/service.repository.interface";
import { namedService, serviceDuration } from "../entities/service";
import { services } from "./schema";

export class PostgresServices implements ServiceRepository {
  constructor(private readonly database: Database) {}

  async listServices() {
    const rows = await this.database.db.select().from(services);
    return rows
      .map((row) => namedService(row.id, row.name, row.durationMinutes))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async getService(id: string) {
    const [row] = await this.database.db
      .select()
      .from(services)
      .where(eq(services.id, id));
    return row ? namedService(row.id, row.name, row.durationMinutes) : null;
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
}
