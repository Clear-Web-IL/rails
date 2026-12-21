import {
  Forbidden,
  InvalidBooking,
  UnknownCatalog,
} from "../../../entities/errors/appointment";
import { canAdminister } from "../../../entities/models/access";
import type { Principal } from "../../../entities/models/principal";
import {
  weeklyHours,
  type Hours,
} from "../../../entities/models/schedule";
import type { CatalogRepository } from "../../repositories/catalog.repository.interface";

export const replaceWorkerHours =
  (catalog: CatalogRepository) =>
  async (principal: Principal, id: string, hours: readonly Hours[]) => {
    if (!canAdminister(principal)) throw new Forbidden();
    const worker = await catalog.getWorker(id);
    if (!worker) throw new UnknownCatalog();
    try {
      weeklyHours(hours);
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking();
      throw error;
    }
    const updated = await catalog.replaceWorkerHours(id, hours);
    if (!updated) throw new UnknownCatalog();
    return updated;
  };

export type ReplaceWorkerHours = ReturnType<typeof replaceWorkerHours>;
