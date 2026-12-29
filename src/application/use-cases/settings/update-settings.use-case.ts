import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import { AuthorizationError } from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";
import type { Settings, UpdateSettings } from "@/src/entities/models/settings";

export type IUpdateSettingsUseCase = ReturnType<typeof updateSettingsUseCase>;

export const updateSettingsUseCase =
  (settingsRepository: ISettingsRepository) =>
  async (principal: Principal, update: UpdateSettings): Promise<Settings> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    return settingsRepository.update(update);
  };
