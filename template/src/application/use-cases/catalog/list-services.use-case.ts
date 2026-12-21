import type { CatalogRepository } from "../../repositories/catalog.repository.interface";

export const listServices = (catalog: CatalogRepository) => async () =>
  catalog.listServices();

export type ListServices = ReturnType<typeof listServices>;
