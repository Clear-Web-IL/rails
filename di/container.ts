import { createContainer } from "@evyweb/ioctopus";

import { createHealthModule } from "@/di/modules/health.module";
import { createRepositoriesModule } from "@/di/modules/repositories.module";
import { createServicesModule } from "@/di/modules/services.module";
import { createWorkersModule } from "@/di/modules/workers.module";
import { DI_SYMBOLS, type DI_RETURN_TYPES } from "@/di/types";

const ApplicationContainer = createContainer();

ApplicationContainer.load(Symbol("HealthModule"), createHealthModule());
ApplicationContainer.load(Symbol("ServicesModule"), createServicesModule());
ApplicationContainer.load(Symbol("WorkersModule"), createWorkersModule());
ApplicationContainer.load(
  Symbol("RepositoriesModule"),
  createRepositoriesModule(),
);

export function getInjection<K extends keyof typeof DI_SYMBOLS>(
  symbol: K,
): DI_RETURN_TYPES[K] {
  return ApplicationContainer.get(DI_SYMBOLS[symbol]);
}
