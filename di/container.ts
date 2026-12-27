import { createContainer } from "@evyweb/ioctopus";

import { createHealthModule } from "@/di/modules/health.module";
import { DI_SYMBOLS, type DI_RETURN_TYPES } from "@/di/types";

const ApplicationContainer = createContainer();

ApplicationContainer.load(Symbol("HealthModule"), createHealthModule());

export function getInjection<K extends keyof typeof DI_SYMBOLS>(
  symbol: K,
): DI_RETURN_TYPES[K] {
  return ApplicationContainer.get(DI_SYMBOLS[symbol]);
}
