import type { CatalogRepository } from "../../application/repositories/catalog.repository.interface";
import { serviceDuration, type Service } from "../../entities/models/service";
import type { Worker } from "../../entities/models/schedule";
import { barbershop } from "../catalog/barbershop";

export class MemoryCatalog implements CatalogRepository {
  private readonly timeZoneValue = barbershop.timeZone;
  private readonly services = new Map<string, Service>(
    barbershop.services.map((service) => [service.id, { ...service }]),
  );
  private readonly workers = new Map<string, Worker>(
    barbershop.workers.map((worker) => [worker.id, worker]),
  );

  async timeZone() {
    return this.timeZoneValue;
  }

  async getService(id: string) {
    return this.services.get(id) ?? null;
  }

  async getWorker(id: string) {
    return this.workers.get(id) ?? null;
  }

  async updateServiceDuration(id: string, durationMinutes: number) {
    const current = this.services.get(id);
    if (!current) return null;
    const updated = {
      ...current,
      durationMinutes: serviceDuration(durationMinutes),
    };
    this.services.set(id, updated);
    return updated;
  }
}
