import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import { defaultSettings } from "@/src/entities/models/settings";
import type { Service } from "@/src/entities/models/service";

export type IGetServicesUseCase = ReturnType<typeof getServicesUseCase>;

export const getServicesUseCase =
  (servicesRepository: IServicesRepository) =>
  async (): Promise<{ timeZone: string; services: Service[] }> => {
    return {
      timeZone: defaultSettings.timeZone,
      services: await servicesRepository.list(),
    };
  };
