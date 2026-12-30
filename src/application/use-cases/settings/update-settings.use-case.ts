import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import { AuthorizationError, BookingRuleError } from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";
import type { Settings, UpdateSettings } from "@/src/entities/models/settings";

export type IUpdateSettingsUseCase = ReturnType<typeof updateSettingsUseCase>;

export const updateSettingsUseCase =
  (
    settingsRepository: ISettingsRepository,
    workersRepository: IWorkersRepository,
  ) =>
  async (principal: Principal, update: UpdateSettings): Promise<Settings> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    if (update.workerMode === "single") {
      const workers = await workersRepository.list();
      if (workers.length !== 1) {
        throw new BookingRuleError("Single worker mode needs one worker");
      }
    }
    return settingsRepository.update(update);
  };
