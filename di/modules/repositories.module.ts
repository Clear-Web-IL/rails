import { createModule } from "@evyweb/ioctopus";

import { AccountsRepository } from "@/src/infrastructure/repositories/accounts.repository";
import { AppointmentsRepository } from "@/src/infrastructure/repositories/appointments.repository";
import { OtpChallengesRepository } from "@/src/infrastructure/repositories/otp-challenges.repository";
import { ServicesRepository } from "@/src/infrastructure/repositories/services.repository";
import { SessionsRepository } from "@/src/infrastructure/repositories/sessions.repository";
import { SettingsRepository } from "@/src/infrastructure/repositories/settings.repository";
import { WorkersRepository } from "@/src/infrastructure/repositories/workers.repository";
import {
  createInMemoryTransactionContext,
  InMemoryUnitOfWork,
} from "@/src/infrastructure/services/in-memory-unit-of-work.service";
import { DI_SYMBOLS } from "@/di/types";

function createInMemoryRepositories() {
  const context = createInMemoryTransactionContext();
  const unitOfWork = new InMemoryUnitOfWork(context);

  return {
    context,
    accounts: new AccountsRepository(unitOfWork.table()),
    appointments: new AppointmentsRepository(unitOfWork.table()),
    sessions: new SessionsRepository(unitOfWork.table()),
    settings: new SettingsRepository(unitOfWork.table()),
    otpChallenges: new OtpChallengesRepository(unitOfWork.table()),
    services: new ServicesRepository(unitOfWork.table()),
    workers: new WorkersRepository(unitOfWork.table()),
  };
}

// Next can evaluate the DI graph separately for each route. Share process-local
// repositories, while each graph keeps its own controllers and transaction errors.
const storageKey = Symbol.for("rails.inMemoryRepositories");
const runtime = globalThis as typeof globalThis & {
  [storageKey]?: ReturnType<typeof createInMemoryRepositories>;
};

export function createRepositoriesModule() {
  const repositoriesModule = createModule();
  const storage = runtime[storageKey] ??= createInMemoryRepositories();

  repositoriesModule
    .bind(DI_SYMBOLS.IUnitOfWork)
    .toValue(new InMemoryUnitOfWork(storage.context));
  repositoriesModule
    .bind(DI_SYMBOLS.IAccountsRepository)
    .toValue(storage.accounts);
  repositoriesModule
    .bind(DI_SYMBOLS.IAppointmentsRepository)
    .toValue(storage.appointments);
  repositoriesModule
    .bind(DI_SYMBOLS.ISessionsRepository)
    .toValue(storage.sessions);
  repositoriesModule
    .bind(DI_SYMBOLS.ISettingsRepository)
    .toValue(storage.settings);
  repositoriesModule
    .bind(DI_SYMBOLS.IOtpChallengesRepository)
    .toValue(storage.otpChallenges);
  repositoriesModule
    .bind(DI_SYMBOLS.IServicesRepository)
    .toValue(storage.services);
  repositoriesModule
    .bind(DI_SYMBOLS.IWorkersRepository)
    .toValue(storage.workers);

  return repositoriesModule;
}
