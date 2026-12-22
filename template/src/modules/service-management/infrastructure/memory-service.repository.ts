import type {
  ServiceRepository,
  ServiceUpdate,
} from "../application/repositories/service.repository.interface";
import {
  namedService,
  serviceDuration,
  type Service,
} from "../entities/service";
import { seededServices } from "./seed";

export class MemoryServices implements ServiceRepository {
  private readonly services = new Map<string, Service>(
    seededServices.map((service) => [service.id, { ...service }]),
  );

  async listServices() {
    return [...this.services.values()].map((service) => ({ ...service }));
  }

  async getService(id: string) {
    const service = this.services.get(id);
    return service ? { ...service } : null;
  }

  async updateService(id: string, update: ServiceUpdate) {
    const current = this.services.get(id);
    if (!current) return null;
    const updated = namedService(
      current.id,
      update.name ?? current.name,
      update.durationMinutes ?? current.durationMinutes,
    );
    this.services.set(id, updated);
    return { ...updated };
  }

  async updateServiceDuration(id: string, durationMinutes: number) {
    return this.updateService(id, {
      durationMinutes: serviceDuration(durationMinutes),
    });
  }
}
