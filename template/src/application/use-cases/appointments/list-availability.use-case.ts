import { InvalidBooking } from "../../../entities/errors/appointment";
import type { Interval } from "../../../entities/models/appointment";
import {
  availableSlots,
  type Hours,
} from "../../../entities/models/schedule";
import type { AppointmentsRepository } from "../../repositories/appointments.repository.interface";
import type { CatalogRepository } from "../../repositories/catalog.repository.interface";

export type AvailabilityRequest = {
  serviceId: string;
  workerId: string;
  date: string;
};

type SlotFinder = (input: {
  date: string;
  durationMinutes: number;
  hours: readonly Hours[];
  timeZone: string;
  booked: readonly Interval[];
}) => Interval[];

export const listAvailability =
  (
    repository: AppointmentsRepository,
    catalog: CatalogRepository,
    slots: SlotFinder = availableSlots,
  ) =>
  async (request: AvailabilityRequest) => {
    const service = await catalog.getService(request.serviceId);
    const worker = await catalog.getWorker(request.workerId);
    if (!service || !worker) throw new InvalidBooking();
    try {
      const booked = await repository.list(worker.id);
      return slots({
        date: request.date,
        durationMinutes: service.durationMinutes,
        hours: worker.hours,
        timeZone: await catalog.timeZone(),
        booked,
      });
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking();
      throw error;
    }
  };

export type ListAvailability = ReturnType<typeof listAvailability>;
