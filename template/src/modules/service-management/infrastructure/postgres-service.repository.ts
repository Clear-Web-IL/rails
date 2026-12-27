import { eq } from "drizzle-orm";
import type { Database } from "@/src/core/database";
import type {
  ServiceCreate,
  ServiceRepository,
  ServiceUpdate,
} from "@/src/modules/service-management/application/repositories/service.repository.interface";
import {
  applyServiceUpdate,
  namedService,
  serviceDuration,
  servicePriceCents,
} from "@/src/modules/service-management/entities/service";
import { services } from "@/src/modules/service-management/infrastructure/schema";

function fromRow(row: {
  id: string;
  name: string;
  nameHe: string | null;
  durationMinutes: number;
  priceCents: number;
  image: string | null;
  description: string | null;
}) {
  return namedService(row.id, row.name, row.durationMinutes, {
    en: row.name,
    he: row.nameHe ?? "",
  }, {
    price: (row.priceCents ?? 0) / 100,
    image: row.image ?? "",
    description: row.description ?? "",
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

  async createService(service: ServiceCreate) {
    const created = namedService(
      service.id,
      service.names.en,
      service.durationMinutes,
      service.names,
      service,
    );
    const [row] = await this.database.db
      .insert(services)
      .values({
        id: created.id,
        name: created.name,
        nameHe: created.names.he,
        durationMinutes: created.durationMinutes,
        priceCents: servicePriceCents(created.price),
        image: created.image,
        description: created.description,
      })
      .returning();
    return fromRow(row);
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
        priceCents: servicePriceCents(updated.price),
        image: updated.image,
        description: updated.description,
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

  async deleteService(id: string) {
    const removed = await this.database.db
      .delete(services)
      .where(eq(services.id, id))
      .returning();
    return removed.length > 0;
  }
}
