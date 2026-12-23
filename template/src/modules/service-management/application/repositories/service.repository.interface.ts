import type { Service, ServiceNames } from "@/src/modules/service-management/entities/service";

export type ServiceUpdate = {
  readonly name?: string;
  readonly names?: Partial<ServiceNames>;
  readonly durationMinutes?: number;
};

export interface ServiceRepository {
  listServices(): Promise<Service[]>;
  getService(id: string): Promise<Service | null>;
  updateService(id: string, update: ServiceUpdate): Promise<Service | null>;
  updateServiceDuration(
    id: string,
    durationMinutes: number,
  ): Promise<Service | null>;
}
