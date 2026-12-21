import {
  Forbidden,
  InvalidBooking,
  UnknownCatalog,
} from "../../../entities/errors/appointment";
import { canViewSchedule } from "../../../entities/models/access";
import type { Principal } from "../../../entities/models/principal";
import { localDayBounds } from "../../../entities/models/schedule";
import type { AppointmentsRepository } from "../../repositories/appointments.repository.interface";
import type { CatalogRepository } from "../../repositories/catalog.repository.interface";

export type ScheduleRequest = {
  workerId: string;
  from: string;
  to: string;
};

export const listSchedule =
  (repository: AppointmentsRepository, catalog: CatalogRepository) =>
  async (principal: Principal, request: ScheduleRequest) => {
    if (!canViewSchedule(principal, request.workerId)) throw new Forbidden();
    const worker = await catalog.getWorker(request.workerId);
    if (!worker) throw new UnknownCatalog();
    try {
      const bounds = localDayBounds(
        request.from,
        request.to,
        await catalog.timeZone(),
      );
      return repository.listSchedule(worker.id, bounds.start, bounds.end);
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking();
      throw error;
    }
  };

export type ListSchedule = ReturnType<typeof listSchedule>;
