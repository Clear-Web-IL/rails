import {
  appointmentInterval,
  type Interval,
} from "../../entities/appointment";
import {
  Forbidden,
  InvalidBooking,
  SlotTaken,
} from "../../../../core/errors";
import { bookingOwner, canBook } from "../../entities/access";
import { fitsWorkingHours } from "../../entities/calendar";
import type { Principal } from "../../../authentication/public";
import type { AppointmentsRepository } from "../repositories/appointments.repository.interface";
import type { BookingCatalog } from "../repositories/booking-catalog.interface";
import {
  defaultSettings,
  type BusinessConfig,
} from "../../../../core/config";

export type BookingRequest = {
  start: number;
  serviceId: string;
  workerId: string;
};

export const bookAppointment =
  (
    repository: AppointmentsRepository,
    catalog: BookingCatalog,
    interval: (
      start: number,
      durationMinutes: number,
    ) => Interval = appointmentInterval,
    config?: BusinessConfig,
  ) =>
  async (principal: Principal, request: BookingRequest) => {
    if (!canBook(principal, request.workerId)) throw new Forbidden();
    const settings = config ? await config.settings() : defaultSettings;
    if (!settings.bookingEnabled) throw new InvalidBooking();
    const service = await catalog.getService(request.serviceId);
    const worker = await catalog.getWorker(request.workerId);
    if (!service || !worker) throw new InvalidBooking();
    if (settings.workerMode === "single") {
      const [primary] = [...(await catalog.listWorkers())].sort((a, b) =>
        a.id.localeCompare(b.id),
      );
      if (!primary || primary.id !== worker.id) throw new InvalidBooking();
    }
    let reserved: Interval;
    try {
      reserved = interval(request.start, service.durationMinutes);
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking();
      throw error;
    }
    const timeZone = await catalog.timeZone();
    if (!fitsWorkingHours(reserved, worker.hours, timeZone)) {
      throw new InvalidBooking();
    }
    const appointment = await repository.reserve({
      ...reserved,
      workerId: worker.id,
      serviceId: service.id,
      ownerId: bookingOwner(principal),
    });
    if (!appointment) throw new SlotTaken();
    return appointment;
  };

export type BookAppointment = ReturnType<typeof bookAppointment>;
