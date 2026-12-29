import { createModule } from "@evyweb/ioctopus";

import { getSettingsUseCase } from "@/src/application/use-cases/settings/get-settings.use-case";
import { updateSettingsUseCase } from "@/src/application/use-cases/settings/update-settings.use-case";
import { transactional } from "@/di/transactional";
import { DI_SYMBOLS } from "@/di/types";

export function createSettingsModule() {
  const settingsModule = createModule();

  settingsModule
    .bind(DI_SYMBOLS.IGetSettingsUseCase)
    .toHigherOrderFunction(getSettingsUseCase, [DI_SYMBOLS.ISettingsRepository]);
  settingsModule
    .bind(DI_SYMBOLS.IUpdateSettingsUseCase)
    .toHigherOrderFunction(transactional(updateSettingsUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IWorkersRepository,
    ]);

  return settingsModule;
}
