import type { BusinessConfig } from "@/src/core/config";
import type { BookingCatalog } from "@/src/modules/appointment-management/public";
import type { ServiceRepository } from "@/src/modules/service-management/public";
import type { WorkerRepository } from "@/src/modules/worker-management/public";

export class ComposedBookingCatalog implements BookingCatalog {
  constructor(
    private readonly services: ServiceRepository,
    private readonly workers: WorkerRepository,
    private readonly config: BusinessConfig,
  ) {}

  timeZone() {
    return this.config.timeZone();
  }

  async getService(id: string) {
    const service = await this.services.getService(id);
    return service
      ? { id: service.id, durationMinutes: service.durationMinutes }
      : null;
  }

  async getWorker(id: string) {
    const worker = await this.workers.getWorker(id);
    return worker ? { id: worker.id, hours: worker.hours } : null;
  }

  async listWorkers() {
    const workers = await this.workers.listWorkers();
    return workers.map((worker) => ({ id: worker.id, hours: worker.hours }));
  }
}
