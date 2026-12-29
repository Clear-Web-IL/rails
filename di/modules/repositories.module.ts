import { createModule } from "@evyweb/ioctopus";

import { AccountsRepository } from "@/src/infrastructure/repositories/accounts.repository";
import { AppointmentsRepository } from "@/src/infrastructure/repositories/appointments.repository";
import { OtpChallengesRepository } from "@/src/infrastructure/repositories/otp-challenges.repository";
import { SessionsRepository } from "@/src/infrastructure/repositories/sessions.repository";
import { SettingsRepository } from "@/src/infrastructure/repositories/settings.repository";
import { DI_SYMBOLS } from "@/di/types";

export function createRepositoriesModule() {
  const repositoriesModule = createModule();

  repositoriesModule
    .bind(DI_SYMBOLS.IAccountsRepository)
    .toClass(AccountsRepository);
  repositoriesModule
    .bind(DI_SYMBOLS.IAppointmentsRepository)
    .toClass(AppointmentsRepository);
  repositoriesModule
    .bind(DI_SYMBOLS.ISessionsRepository)
    .toClass(SessionsRepository);
  repositoriesModule
    .bind(DI_SYMBOLS.ISettingsRepository)
    .toClass(SettingsRepository);
  repositoriesModule
    .bind(DI_SYMBOLS.IOtpChallengesRepository)
    .toClass(OtpChallengesRepository);

  return repositoriesModule;
}
