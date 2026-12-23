import { InvalidBooking } from "../../../../core/errors";
import type { Interval } from "../../entities/appointment";
import { availableSlots } from "../../entities/calendar";
import type { Hours } from "../../../worker-management/public";
import type { AppointmentsRepository } from "../repositories/appointments.repository.interface";
import type { BookingCatalog } from "../repositories/booking-catalog.interface";
import {
  defaultSettings,
  type BusinessConfig,
} from "../../../../core/config";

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
    catalog: BookingCatalog,
    slots: SlotFinder = availableSlots,
    config?: BusinessConfig,
  ) =>
  async (request: AvailabilityRequest) => {
    const settings = config ? await config.settings() : defaultSettings;
    const service = await catalog.getService(request.serviceId);
    const worker = await catalog.getWorker(request.workerId);
    if (!service || !worker) throw new InvalidBooking();
    if (settings.workerMode === "single") {
      const [primary] = [...(await catalog.listWorkers())].sort((a, b) =>
        a.id.localeCompare(b.id),
      );
      if (!primary || primary.id !== worker.id) throw new InvalidBooking();
    }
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
