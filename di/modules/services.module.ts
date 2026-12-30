import { createModule } from "@evyweb/ioctopus";

import { createServiceUseCase } from "@/src/application/use-cases/services/create-service.use-case";
import { deleteServiceUseCase } from "@/src/application/use-cases/services/delete-service.use-case";
import { getServiceUseCase } from "@/src/application/use-cases/services/get-service.use-case";
import { getServicesUseCase } from "@/src/application/use-cases/services/get-services.use-case";
import { updateServiceUseCase } from "@/src/application/use-cases/services/update-service.use-case";
import { getServicesController } from "@/src/interface-adapters/controllers/services/get-services.controller";
import { transactional } from "@/di/transactional";
import { DI_SYMBOLS } from "@/di/types";

export function createServicesModule() {
  const servicesModule = createModule();

  servicesModule
    .bind(DI_SYMBOLS.IGetServicesUseCase)
    .toHigherOrderFunction(getServicesUseCase, [
      DI_SYMBOLS.IServicesRepository,
      DI_SYMBOLS.ISettingsRepository,
    ]);
  servicesModule
    .bind(DI_SYMBOLS.IGetServiceUseCase)
    .toHigherOrderFunction(getServiceUseCase, [DI_SYMBOLS.IServicesRepository]);
  servicesModule
    .bind(DI_SYMBOLS.ICreateServiceUseCase)
    .toHigherOrderFunction(createServiceUseCase, [
      DI_SYMBOLS.IServicesRepository,
    ]);
  servicesModule
    .bind(DI_SYMBOLS.IUpdateServiceUseCase)
    .toHigherOrderFunction(transactional(updateServiceUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IServicesRepository,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.IClockService,
    ]);
  servicesModule
    .bind(DI_SYMBOLS.IDeleteServiceUseCase)
    .toHigherOrderFunction(transactional(deleteServiceUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IServicesRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IAppointmentsRepository,
    ]);
  servicesModule
    .bind(DI_SYMBOLS.IGetServicesController)
    .toHigherOrderFunction(getServicesController, [
      DI_SYMBOLS.IGetServicesUseCase,
    ]);

  return servicesModule;
}
