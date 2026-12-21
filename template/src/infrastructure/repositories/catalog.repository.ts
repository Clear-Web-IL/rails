import type {
  CatalogRepository,
  ServiceUpdate,
} from "../../application/repositories/catalog.repository.interface";
import {
  namedService,
  serviceDuration,
  type Service,
} from "../../entities/models/service";
import { namedWorker, type Hours, type Worker } from "../../entities/models/schedule";
import { barbershop } from "../catalog/barbershop";

export class MemoryCatalog implements CatalogRepository {
  private readonly timeZoneValue = barbershop.timeZone;
  private readonly services = new Map<string, Service>(
    barbershop.services.map((service) => [service.id, { ...service }]),
  );
  private readonly workers = new Map<string, Worker>(
    barbershop.workers.map((worker) => [
      worker.id,
      namedWorker(
        worker.id,
        worker.name,
        worker.hours.map((hours) => ({ ...hours })),
      ),
    ]),
  );

  async timeZone() {
    return this.timeZoneValue;
  }

  async listServices() {
    return [...this.services.values()].map((service) => ({ ...service }));
  }

  async listWorkers() {
    return [...this.workers.values()].map((worker) =>
      namedWorker(
        worker.id,
        worker.name,
        worker.hours.map((hours) => ({ ...hours })),
      ),
    );
  }

  async getService(id: string) {
    const service = this.services.get(id);
    return service ? { ...service } : null;
  }

  async getWorker(id: string) {
    const worker = this.workers.get(id);
    return worker
      ? namedWorker(
          worker.id,
          worker.name,
          worker.hours.map((hours) => ({ ...hours })),
        )
      : null;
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

  async replaceWorkerHours(id: string, hours: readonly Hours[]) {
    const current = this.workers.get(id);
    if (!current) return null;
    const updated = namedWorker(current.id, current.name, hours);
    this.workers.set(id, updated);
    return namedWorker(
      updated.id,
      updated.name,
      updated.hours.map((entry) => ({ ...entry })),
    );
  }
}
