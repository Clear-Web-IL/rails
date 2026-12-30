import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { Service } from "@/src/entities/models/service";

export type IGetServicesUseCase = ReturnType<typeof getServicesUseCase>;

export const getServicesUseCase =
  (
    servicesRepository: IServicesRepository,
    settingsRepository: ISettingsRepository,
  ) =>
  async (): Promise<{ timeZone: string; services: Service[] }> => {
    const settings = await settingsRepository.get();
    return {
      timeZone: settings.timeZone,
      services: await servicesRepository.list(),
    };
  };
