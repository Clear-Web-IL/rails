import { createContainer } from "@evyweb/ioctopus";

import { createAppointmentsModule } from "@/di/modules/appointments.module";
import { createAuthModule } from "@/di/modules/auth.module";
import { createHealthModule } from "@/di/modules/health.module";
import { createRepositoriesModule } from "@/di/modules/repositories.module";
import { createServicesModule } from "@/di/modules/services.module";
import { createSettingsModule } from "@/di/modules/settings.module";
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
ApplicationContainer.load(Symbol("SettingsModule"), createSettingsModule());
ApplicationContainer.load(
  Symbol("AppointmentsModule"),
  createAppointmentsModule(),
);
ApplicationContainer.load(Symbol("AuthModule"), createAuthModule());

export function getInjection<K extends keyof typeof DI_SYMBOLS>(
  symbol: K,
): DI_RETURN_TYPES[K] {
  return ApplicationContainer.get(DI_SYMBOLS[symbol]);
}
