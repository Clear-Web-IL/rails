import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { Settings } from "@/src/entities/models/settings";

export type IGetSettingsUseCase = ReturnType<typeof getSettingsUseCase>;

export const getSettingsUseCase =
  (settingsRepository: ISettingsRepository) => async (): Promise<Settings> => {
    return settingsRepository.get();
  };
