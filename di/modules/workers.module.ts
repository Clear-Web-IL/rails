import { createModule } from "@evyweb/ioctopus";

import { createWorkerUseCase } from "@/src/application/use-cases/workers/create-worker.use-case";
import { deleteWorkerUseCase } from "@/src/application/use-cases/workers/delete-worker.use-case";
import { getWorkerUseCase } from "@/src/application/use-cases/workers/get-worker.use-case";
import { getWorkersUseCase } from "@/src/application/use-cases/workers/get-workers.use-case";
import { replaceWorkerHoursUseCase } from "@/src/application/use-cases/workers/replace-worker-hours.use-case";
import { updateWorkerUseCase } from "@/src/application/use-cases/workers/update-worker.use-case";
import { getWorkersController } from "@/src/interface-adapters/controllers/workers/get-workers.controller";
import { transactional } from "@/di/transactional";
import { DI_SYMBOLS } from "@/di/types";

export function createWorkersModule() {
  const workersModule = createModule();

  workersModule
    .bind(DI_SYMBOLS.IGetWorkersUseCase)
    .toHigherOrderFunction(getWorkersUseCase, [DI_SYMBOLS.IWorkersRepository]);
  workersModule
    .bind(DI_SYMBOLS.IGetWorkerUseCase)
    .toHigherOrderFunction(getWorkerUseCase, [DI_SYMBOLS.IWorkersRepository]);
  workersModule
    .bind(DI_SYMBOLS.ICreateWorkerUseCase)
    .toHigherOrderFunction(transactional(createWorkerUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.IServicesRepository,
      DI_SYMBOLS.ISettingsRepository,
    ]);
  workersModule
    .bind(DI_SYMBOLS.IUpdateWorkerUseCase)
    .toHigherOrderFunction(transactional(updateWorkerUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IAccountsRepository,
      DI_SYMBOLS.IServicesRepository,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.IClockService,
    ]);
  workersModule
    .bind(DI_SYMBOLS.IDeleteWorkerUseCase)
    .toHigherOrderFunction(transactional(deleteWorkerUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.ISettingsRepository,
    ]);
  workersModule
    .bind(DI_SYMBOLS.IReplaceWorkerHoursUseCase)
    .toHigherOrderFunction(transactional(replaceWorkerHoursUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IClockService,
    ]);
  workersModule
    .bind(DI_SYMBOLS.IGetWorkersController)
    .toHigherOrderFunction(getWorkersController, [DI_SYMBOLS.IGetWorkersUseCase]);

  return workersModule;
}
