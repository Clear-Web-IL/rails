import { createModule } from "@evyweb/ioctopus";

import { AccountsRepository } from "@/src/infrastructure/repositories/accounts.repository";
import { AppointmentsRepository } from "@/src/infrastructure/repositories/appointments.repository";
import { OtpChallengesRepository } from "@/src/infrastructure/repositories/otp-challenges.repository";
import { ServicesRepository } from "@/src/infrastructure/repositories/services.repository";
import { SessionsRepository } from "@/src/infrastructure/repositories/sessions.repository";
import { SettingsRepository } from "@/src/infrastructure/repositories/settings.repository";
import { WorkersRepository } from "@/src/infrastructure/repositories/workers.repository";
import { InMemoryUnitOfWork } from "@/src/infrastructure/services/in-memory-unit-of-work.service";
import { DI_SYMBOLS } from "@/di/types";

export function createRepositoriesModule() {
  const repositoriesModule = createModule();
  const unitOfWork = new InMemoryUnitOfWork();

  repositoriesModule.bind(DI_SYMBOLS.IUnitOfWork).toValue(unitOfWork);
  repositoriesModule
    .bind(DI_SYMBOLS.IAccountsRepository)
    .toValue(new AccountsRepository(unitOfWork.table()));
  repositoriesModule
    .bind(DI_SYMBOLS.IAppointmentsRepository)
    .toValue(new AppointmentsRepository(unitOfWork.table()));
  repositoriesModule
    .bind(DI_SYMBOLS.ISessionsRepository)
    .toValue(new SessionsRepository(unitOfWork.table()));
  repositoriesModule
    .bind(DI_SYMBOLS.ISettingsRepository)
    .toValue(new SettingsRepository(unitOfWork.table()));
  repositoriesModule
    .bind(DI_SYMBOLS.IOtpChallengesRepository)
    .toValue(new OtpChallengesRepository(unitOfWork.table()));
  repositoriesModule
    .bind(DI_SYMBOLS.IServicesRepository)
    .toValue(new ServicesRepository(unitOfWork.table()));
  repositoriesModule
    .bind(DI_SYMBOLS.IWorkersRepository)
    .toValue(new WorkersRepository(unitOfWork.table()));

  return repositoriesModule;
}
