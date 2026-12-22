import {
  Forbidden,
  InvalidBooking,
  UnknownCatalog,
} from "../../../../core/errors";
import { canAdminister, type Principal } from "../../../authentication/public";
import { namedService } from "../../entities/service";
import type {
  ServiceRepository,
  ServiceUpdate,
} from "../repositories/service.repository.interface";

export const updateService =
  (services: ServiceRepository) =>
  async (principal: Principal, id: string, update: ServiceUpdate) => {
    if (!canAdminister(principal)) throw new Forbidden();
    if (update.name === undefined && update.durationMinutes === undefined) {
      throw new InvalidBooking();
    }
    const current = await services.getService(id);
    if (!current) throw new UnknownCatalog();
    try {
      namedService(
        current.id,
        update.name ?? current.name,
        update.durationMinutes ?? current.durationMinutes,
      );
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking();
      throw error;
    }
    const updated = await services.updateService(id, update);
    if (!updated) throw new UnknownCatalog();
    return updated;
  };

export type UpdateService = ReturnType<typeof updateService>;
