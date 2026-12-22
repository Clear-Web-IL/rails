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
  ) =>
  async (principal: Principal, request: BookingRequest) => {
    if (!canBook(principal, request.workerId)) throw new Forbidden();
    const service = await catalog.getService(request.serviceId);
    const worker = await catalog.getWorker(request.workerId);
    if (!service || !worker) throw new InvalidBooking();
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
