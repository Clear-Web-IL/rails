import { createModule } from "@evyweb/ioctopus";

import { getHealthUseCase } from "@/src/application/use-cases/health/get-health.use-case";
import { ClockService } from "@/src/infrastructure/services/clock.service";
import { getHealthController } from "@/src/interface-adapters/controllers/health/get-health.controller";
import { DI_SYMBOLS } from "@/di/types";

export function createHealthModule() {
  const healthModule = createModule();

  healthModule.bind(DI_SYMBOLS.IClockService).toClass(ClockService);
  healthModule
    .bind(DI_SYMBOLS.IGetHealthUseCase)
    .toHigherOrderFunction(getHealthUseCase, [DI_SYMBOLS.IClockService]);
  healthModule
    .bind(DI_SYMBOLS.IGetHealthController)
    .toHigherOrderFunction(getHealthController, [DI_SYMBOLS.IGetHealthUseCase]);

  return healthModule;
}
