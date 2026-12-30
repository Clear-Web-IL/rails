import { createModule } from "@evyweb/ioctopus";
import type { BusinessConfig } from "@/src/core/config";
import { createService } from "@/src/modules/service-management/application/use-cases/create-service.use-case";
import { deleteService } from "@/src/modules/service-management/application/use-cases/delete-service.use-case";
import { listServices } from "@/src/modules/service-management/application/use-cases/list-services.use-case";
import { updateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import { createServiceController } from "@/src/modules/service-management/interface-adapters/create-service.controller";
import { deleteServiceController } from "@/src/modules/service-management/interface-adapters/delete-service.controller";
import { listServicesController } from "@/src/modules/service-management/interface-adapters/list-services.controller";
import { updateServiceController } from "@/src/modules/service-management/interface-adapters/update-service.controller";
import type {
  ServiceRepository,
  ServiceUsage,
} from "@/src/modules/service-management/application/repositories/service.repository.interface";

export type ServiceRegistry = {
  services: ServiceRepository;
  serviceUsage: ServiceUsage;
  config: BusinessConfig;
  listServices: ReturnType<typeof listServices>;
  createService: ReturnType<typeof createService>;
  updateService: ReturnType<typeof updateService>;
  deleteService: ReturnType<typeof deleteService>;
  listServicesController: ReturnType<typeof listServicesController>;
  createServiceController: ReturnType<typeof createServiceController>;
  updateServiceController: ReturnType<typeof updateServiceController>;
  deleteServiceController: ReturnType<typeof deleteServiceController>;
};

export function serviceManagementModule(
  services: ServiceRepository,
  config: BusinessConfig,
  serviceUsage: ServiceUsage = { serviceInUse: async () => false },
) {
  const module = createModule<ServiceRegistry>();
  module.bind("services").toValue(services);
  module.bind("serviceUsage").toValue(serviceUsage);
  module.bind("config").toValue(config);
  module
    .bind("listServices")
    .toHigherOrderFunction(listServices, ["services", "config"]);
  module.bind("createService").toHigherOrderFunction(createService, ["services"]);
  module
    .bind("updateService")
    .toHigherOrderFunction(updateService, ["services"]);
  module
    .bind("deleteService")
    .toHigherOrderFunction(deleteService, ["services", "serviceUsage"]);
  module
    .bind("listServicesController")
    .toHigherOrderFunction(listServicesController, ["listServices"]);
  module
    .bind("createServiceController")
    .toHigherOrderFunction(createServiceController, ["createService"]);
  module
    .bind("updateServiceController")
    .toHigherOrderFunction(updateServiceController, ["updateService"]);
  module
    .bind("deleteServiceController")
    .toHigherOrderFunction(deleteServiceController, ["deleteService"]);
  return module;
}
