import {
  ChangeRejected,
  Forbidden,
  UnknownCatalog,
} from "@/src/core/errors";
import { canAdminister, type Principal } from "@/src/modules/authentication/public";
import type {
  ServiceRepository,
  ServiceUsage,
} from "@/src/modules/service-management/application/repositories/service.repository.interface";

export const deleteService =
  (services: ServiceRepository, usage: ServiceUsage) =>
  async (principal: Principal, id: string) => {
    if (!canAdminister(principal)) throw new Forbidden();
    const current = await services.getService(id);
    if (!current) throw new UnknownCatalog();
    if (await usage.serviceInUse(id)) throw new ChangeRejected("catalog_in_use");
    const removed = await services.deleteService(id);
    if (!removed) throw new UnknownCatalog();
    return current;
  };

export type DeleteService = ReturnType<typeof deleteService>;
