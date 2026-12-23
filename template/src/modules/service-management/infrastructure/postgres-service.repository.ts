import { eq } from "drizzle-orm";
import type { Database } from "@/src/core/database";
import type {
  ServiceRepository,
  ServiceUpdate,
} from "@/src/modules/service-management/application/repositories/service.repository.interface";
import {
  applyServiceUpdate,
  namedService,
  serviceDuration,
} from "@/src/modules/service-management/entities/service";
import { services } from "@/src/modules/service-management/infrastructure/schema";

function fromRow(row: {
  id: string;
  name: string;
  nameHe: string | null;
  durationMinutes: number;
}) {
  return namedService(row.id, row.name, row.durationMinutes, {
    en: row.name,
    he: row.nameHe ?? "",
  });
}

export class PostgresServices implements ServiceRepository {
  constructor(private readonly database: Database) {}

  async listServices() {
    const rows = await this.database.db.select().from(services);
    return rows.map(fromRow).sort((a, b) => a.id.localeCompare(b.id));
  }

  async getService(id: string) {
    const [row] = await this.database.db
      .select()
      .from(services)
      .where(eq(services.id, id));
    return row ? fromRow(row) : null;
  }

  async updateService(id: string, update: ServiceUpdate) {
    const current = await this.getService(id);
    if (!current) return null;
    const updated = applyServiceUpdate(current, update);
    const [row] = await this.database.db
      .update(services)
      .set({
        name: updated.name,
        nameHe: updated.names.he,
        durationMinutes: updated.durationMinutes,
      })
      .where(eq(services.id, id))
      .returning();
    return row ? fromRow(row) : null;
  }

  async updateServiceDuration(id: string, durationMinutes: number) {
    return this.updateService(id, {
      durationMinutes: serviceDuration(durationMinutes),
    });
  }
}
