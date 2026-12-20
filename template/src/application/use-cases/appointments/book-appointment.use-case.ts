import {
  appointmentInterval,
  type Interval,
} from "../../../entities/models/appointment";
import {
  InvalidBooking,
  SlotTaken,
} from "../../../entities/errors/appointment";
import { fitsWorkingHours } from "../../../entities/models/schedule";
import type { AppointmentsRepository } from "../../repositories/appointments.repository.interface";
import type { CatalogRepository } from "../../repositories/catalog.repository.interface";

export type BookingRequest = {
  start: number;
  serviceId: string;
  workerId: string;
};

export const bookAppointment =
  (
    repository: AppointmentsRepository,
    catalog: CatalogRepository,
    interval: (
      start: number,
      durationMinutes: number,
    ) => Interval = appointmentInterval,
  ) =>
  async (request: BookingRequest) => {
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
    });
    if (!appointment) throw new SlotTaken();
    return appointment;
  };

export type BookAppointment = ReturnType<typeof bookAppointment>;
