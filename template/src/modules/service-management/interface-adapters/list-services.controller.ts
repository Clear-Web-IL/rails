import type { ListServices } from "@/src/modules/service-management/application/use-cases/list-services.use-case";

export const listServicesController = (list: ListServices) => async () =>
  list();
