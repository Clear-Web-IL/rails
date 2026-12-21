import type { CatalogRepository } from "../../repositories/catalog.repository.interface";

export const listServices = (catalog: CatalogRepository) => async () => ({
  timeZone: await catalog.timeZone(),
  services: await catalog.listServices(),
});

export type ListServices = ReturnType<typeof listServices>;
