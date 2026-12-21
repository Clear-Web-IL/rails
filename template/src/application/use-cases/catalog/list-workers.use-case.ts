import type { CatalogRepository } from "../../repositories/catalog.repository.interface";

export const listWorkers = (catalog: CatalogRepository) => async () =>
  catalog.listWorkers();

export type ListWorkers = ReturnType<typeof listWorkers>;
