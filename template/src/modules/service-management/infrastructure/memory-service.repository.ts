import type {
  ServiceRepository,
  ServiceUpdate,
} from "@/src/modules/service-management/application/repositories/service.repository.interface";
import {
  applyServiceUpdate,
  serviceDuration,
  type Service,
} from "@/src/modules/service-management/entities/service";
import { seededServices } from "@/src/modules/service-management/infrastructure/seed";

function copy(service: Service): Service {
  return { ...service, names: { ...service.names } };
}

export class MemoryServices implements ServiceRepository {
  private readonly services = new Map<string, Service>(
    seededServices.map((service) => [service.id, copy(service)]),
  );

  async listServices() {
    return [...this.services.values()].map(copy);
  }

  async getService(id: string) {
    const service = this.services.get(id);
    return service ? copy(service) : null;
  }

  async updateService(id: string, update: ServiceUpdate) {
    const current = this.services.get(id);
    if (!current) return null;
    const updated = applyServiceUpdate(current, update);
    this.services.set(id, updated);
    return copy(updated);
  }

  async updateServiceDuration(id: string, durationMinutes: number) {
    return this.updateService(id, {
      durationMinutes: serviceDuration(durationMinutes),
    });
  }
}
