import {
  Forbidden,
  InvalidBooking,
  UnknownCatalog,
} from "../../../entities/errors/appointment";
import { canAdminister } from "../../../entities/models/access";
import type { Principal } from "../../../entities/models/principal";
import { namedService } from "../../../entities/models/service";
import type {
  CatalogRepository,
  ServiceUpdate,
} from "../../repositories/catalog.repository.interface";

export const updateService =
  (catalog: CatalogRepository) =>
  async (principal: Principal, id: string, update: ServiceUpdate) => {
    if (!canAdminister(principal)) throw new Forbidden();
    if (update.name === undefined && update.durationMinutes === undefined) {
      throw new InvalidBooking();
    }
    const current = await catalog.getService(id);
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
    const updated = await catalog.updateService(id, update);
    if (!updated) throw new UnknownCatalog();
    return updated;
  };

export type UpdateService = ReturnType<typeof updateService>;
