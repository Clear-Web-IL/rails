import type { BusinessConfig } from "@/src/core/config";
import type { ServiceRepository } from "@/src/modules/service-management/application/repositories/service.repository.interface";

export const listServices =
  (services: ServiceRepository, config: BusinessConfig) => async () => ({
    timeZone: await config.timeZone(),
    services: await services.listServices(),
  });

export type ListServices = ReturnType<typeof listServices>;
