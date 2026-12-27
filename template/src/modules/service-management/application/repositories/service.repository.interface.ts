import type {
  Service,
  ServiceDetails,
  ServiceNames,
  ServiceUpdate,
} from "@/src/modules/service-management/entities/service";

export type { ServiceUpdate };

export type ServiceCreate = {
  readonly id: string;
  readonly names: ServiceNames;
  readonly durationMinutes: number;
} & Partial<ServiceDetails>;

export interface ServiceUsage {
  serviceInUse(id: string): Promise<boolean>;
}

export interface ServiceRepository {
  listServices(): Promise<Service[]>;
  getService(id: string): Promise<Service | null>;
  createService(service: ServiceCreate): Promise<Service>;
  updateService(id: string, update: ServiceUpdate): Promise<Service | null>;
  updateServiceDuration(
    id: string,
    durationMinutes: number,
  ): Promise<Service | null>;
  deleteService(id: string): Promise<boolean>;
}
