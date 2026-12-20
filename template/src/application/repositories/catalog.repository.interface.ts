import type { Service } from "../../entities/models/service";
import type { Worker } from "../../entities/models/schedule";

export interface CatalogRepository {
  timeZone(): Promise<string>;
  getService(id: string): Promise<Service | null>;
  getWorker(id: string): Promise<Worker | null>;
  updateServiceDuration(
    id: string,
    durationMinutes: number,
  ): Promise<Service | null>;
}
