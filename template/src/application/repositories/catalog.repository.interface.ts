import type { Service } from "../../entities/models/service";
import type { Hours, Worker } from "../../entities/models/schedule";

export type ServiceUpdate = {
  readonly name?: string;
  readonly durationMinutes?: number;
};

export interface CatalogRepository {
  timeZone(): Promise<string>;
  listServices(): Promise<Service[]>;
  listWorkers(): Promise<Worker[]>;
  getService(id: string): Promise<Service | null>;
  getWorker(id: string): Promise<Worker | null>;
  updateService(id: string, update: ServiceUpdate): Promise<Service | null>;
  updateServiceDuration(
    id: string,
    durationMinutes: number,
  ): Promise<Service | null>;
  replaceWorkerHours(
    id: string,
    hours: readonly Hours[],
  ): Promise<Worker | null>;
}
