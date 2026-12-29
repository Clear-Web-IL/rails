import { createModule } from "@evyweb/ioctopus";

import { getServicesUseCase } from "@/src/application/use-cases/services/get-services.use-case";
import { ServicesRepository } from "@/src/infrastructure/repositories/services.repository";
import { getServicesController } from "@/src/interface-adapters/controllers/services/get-services.controller";
import { DI_SYMBOLS } from "@/di/types";

export function createServicesModule() {
  const servicesModule = createModule();

  servicesModule.bind(DI_SYMBOLS.IServicesRepository).toClass(ServicesRepository);
  servicesModule
    .bind(DI_SYMBOLS.IGetServicesUseCase)
    .toHigherOrderFunction(getServicesUseCase, [DI_SYMBOLS.IServicesRepository]);
  servicesModule
    .bind(DI_SYMBOLS.IGetServicesController)
    .toHigherOrderFunction(getServicesController, [
      DI_SYMBOLS.IGetServicesUseCase,
    ]);

  return servicesModule;
}
