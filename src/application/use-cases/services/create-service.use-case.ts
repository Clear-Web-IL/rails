import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import { AuthorizationError } from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";
import type { CreateService, Service } from "@/src/entities/models/service";

export type ICreateServiceUseCase = ReturnType<typeof createServiceUseCase>;

export const createServiceUseCase =
  (servicesRepository: IServicesRepository) =>
  async (principal: Principal, input: CreateService): Promise<Service> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    return servicesRepository.create(input);
  };
