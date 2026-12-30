import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import { NotFoundError } from "@/src/entities/errors/common";
import type { Service } from "@/src/entities/models/service";

export type IGetServiceUseCase = ReturnType<typeof getServiceUseCase>;

export const getServiceUseCase =
  (servicesRepository: IServicesRepository) =>
  async (id: string): Promise<Service> => {
    const service = await servicesRepository.getById(id);
    if (!service) {
      throw new NotFoundError("Service not found");
    }
    return service;
  };
