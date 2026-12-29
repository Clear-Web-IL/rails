import { createModule } from "@evyweb/ioctopus";

import { getWorkersUseCase } from "@/src/application/use-cases/workers/get-workers.use-case";
import { WorkersRepository } from "@/src/infrastructure/repositories/workers.repository";
import { getWorkersController } from "@/src/interface-adapters/controllers/workers/get-workers.controller";
import { DI_SYMBOLS } from "@/di/types";

export function createWorkersModule() {
  const workersModule = createModule();

  workersModule.bind(DI_SYMBOLS.IWorkersRepository).toClass(WorkersRepository);
  workersModule
    .bind(DI_SYMBOLS.IGetWorkersUseCase)
    .toHigherOrderFunction(getWorkersUseCase, [DI_SYMBOLS.IWorkersRepository]);
  workersModule
    .bind(DI_SYMBOLS.IGetWorkersController)
    .toHigherOrderFunction(getWorkersController, [DI_SYMBOLS.IGetWorkersUseCase]);

  return workersModule;
}
