import type {
  CreateService,
  Service,
  UpdateService,
} from "@/src/entities/models/service";

export interface IServicesRepository {
  list(): Promise<Service[]>;
  getById(id: string): Promise<Service | null>;
  create(service: CreateService): Promise<Service>;
  update(id: string, update: UpdateService): Promise<Service | null>;
  delete(id: string): Promise<boolean>;
}
