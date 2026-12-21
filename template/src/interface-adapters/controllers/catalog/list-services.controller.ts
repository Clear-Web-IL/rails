import type { ListServices } from "../../../application/use-cases/catalog/list-services.use-case";

export const listServicesController = (list: ListServices) => async () => ({
  services: await list(),
});
