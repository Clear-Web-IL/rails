import {
  Forbidden,
  InvalidBooking,
  UnknownCatalog,
} from "@/src/core/errors";
import { canAdminister, type Principal } from "@/src/modules/authentication/public";
import {
  applyServiceUpdate,
  type ServiceUpdate,
} from "@/src/modules/service-management/entities/service";
import type { ServiceRepository } from "@/src/modules/service-management/application/repositories/service.repository.interface";

export const updateService =
  (services: ServiceRepository) =>
  async (principal: Principal, id: string, update: ServiceUpdate) => {
    if (!canAdminister(principal)) throw new Forbidden();
    if (
      update.name === undefined &&
      update.names === undefined &&
      update.durationMinutes === undefined &&
      update.price === undefined &&
      update.image === undefined &&
      update.description === undefined
    ) {
      throw new InvalidBooking("invalid_service_update");
    }
    const current = await services.getService(id);
    if (!current) throw new UnknownCatalog();
    try {
      applyServiceUpdate(current, update);
    } catch (error) {
      if (error instanceof RangeError)
        throw new InvalidBooking("invalid_service_update");
      throw error;
    }
    const updated = await services.updateService(id, update);
    if (!updated) throw new UnknownCatalog();
    return updated;
  };

export type UpdateService = ReturnType<typeof updateService>;
