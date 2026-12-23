import { createModule } from "@evyweb/ioctopus";
import type { BusinessConfig } from "@/src/core/config";
import { listServices } from "@/src/modules/service-management/application/use-cases/list-services.use-case";
import { updateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import { listServicesController } from "@/src/modules/service-management/interface-adapters/list-services.controller";
import { updateServiceController } from "@/src/modules/service-management/interface-adapters/update-service.controller";
import type { ServiceRepository } from "@/src/modules/service-management/application/repositories/service.repository.interface";

export type ServiceRegistry = {
  services: ServiceRepository;
  config: BusinessConfig;
  listServices: ReturnType<typeof listServices>;
  updateService: ReturnType<typeof updateService>;
  listServicesController: ReturnType<typeof listServicesController>;
  updateServiceController: ReturnType<typeof updateServiceController>;
};

export function serviceManagementModule(
  services: ServiceRepository,
  config: BusinessConfig,
) {
  const module = createModule<ServiceRegistry>();
  module.bind("services").toValue(services);
  module.bind("config").toValue(config);
  module
    .bind("listServices")
    .toHigherOrderFunction(listServices, ["services", "config"]);
  module
    .bind("updateService")
    .toHigherOrderFunction(updateService, ["services"]);
  module
    .bind("listServicesController")
    .toHigherOrderFunction(listServicesController, ["listServices"]);
  module
    .bind("updateServiceController")
    .toHigherOrderFunction(updateServiceController, ["updateService"]);
  return module;
}
