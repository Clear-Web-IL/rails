import { createModule } from "@evyweb/ioctopus";
import type { BusinessConfig } from "../../../core/config";
import { listServices } from "../application/use-cases/list-services.use-case";
import { updateService } from "../application/use-cases/update-service.use-case";
import { listServicesController } from "../interface-adapters/list-services.controller";
import { updateServiceController } from "../interface-adapters/update-service.controller";
import type { ServiceRepository } from "../application/repositories/service.repository.interface";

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
