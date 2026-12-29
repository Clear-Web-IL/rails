import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import {
  createServiceSchema,
  serviceSchema,
  updateServiceSchema,
  type CreateService,
  type Service,
  type UpdateService,
} from "@/src/entities/models/service";

const seededServices: Service[] = [
  serviceSchema.parse({
    id: "cut",
    names: { en: "Cut", he: "תספורת" },
    durationMinutes: 30,
    price: 80,
    image: "",
    description: "",
  }),
  serviceSchema.parse({
    id: "style",
    names: { en: "Cut and style", he: "תספורת ועיצוב" },
    durationMinutes: 45,
    price: 120,
    image: "",
    description: "",
  }),
];

export class ServicesRepository implements IServicesRepository {
  private readonly services = new Map(
    seededServices.map((service) => [service.id, serviceSchema.parse(service)]),
  );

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
    return created;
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
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.services.delete(id);
  }
}
