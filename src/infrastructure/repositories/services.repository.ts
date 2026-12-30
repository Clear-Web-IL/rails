import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import {
  createServiceSchema,
  serviceSchema,
  updateServiceSchema,
  type CreateService,
  type Service,
  type UpdateService,
} from "@/src/entities/models/service";
import { seededServices } from "@/src/infrastructure/seed/catalog.seed";

export class ServicesRepository implements IServicesRepository {
  constructor(private readonly services = new Map<string, Service>()) {
    for (const service of seededServices) {
      this.services.set(service.id, serviceSchema.parse(service));
    }
  }

  async list(): Promise<Service[]> {
    return [...this.services.values()]
      .map((service) => serviceSchema.parse(service))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async getById(id: string): Promise<Service | null> {
    const service = this.services.get(id);
    return service ? serviceSchema.parse(service) : null;
  }

  async create(service: CreateService): Promise<Service> {
    const created = serviceSchema.parse({
      ...createServiceSchema.parse(service),
      id: crypto.randomUUID(),
    });
    this.services.set(created.id, created);
    return serviceSchema.parse(created);
  }

  async update(id: string, update: UpdateService): Promise<Service | null> {
    const current = this.services.get(id);
    if (!current) {
      return null;
    }

    const updated = serviceSchema.parse({
      ...current,
      ...updateServiceSchema.parse(update),
    });
    this.services.set(id, updated);
    return serviceSchema.parse(updated);
  }

  async delete(id: string): Promise<boolean> {
    return this.services.delete(id);
  }
}
