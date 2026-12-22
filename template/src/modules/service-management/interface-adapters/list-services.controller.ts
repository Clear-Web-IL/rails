import type { ListServices } from "../application/use-cases/list-services.use-case";

export const listServicesController = (list: ListServices) => async () =>
  list();
