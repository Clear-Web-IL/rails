import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import {
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";
import type { Service, UpdateService } from "@/src/entities/models/service";

export type IUpdateServiceUseCase = ReturnType<typeof updateServiceUseCase>;

export const updateServiceUseCase =
  (servicesRepository: IServicesRepository) =>
  async (
    principal: Principal,
    id: string,
    update: UpdateService,
  ): Promise<Service> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    const service = await servicesRepository.update(id, update);
    if (!service) {
      throw new NotFoundError("Service not found");
    }
    return service;
  };
