import {
  appointmentInterval,
  type Interval,
} from "../../../entities/models/appointment";
import {
  ChangeRejected,
  InvalidBooking,
  SlotTaken,
  UnknownAppointment,
} from "../../../entities/errors/appointment";
import { canChange } from "../../../entities/models/lifecycle";
import { fitsWorkingHours } from "../../../entities/models/schedule";
import type { AppointmentsRepository } from "../../repositories/appointments.repository.interface";
import type { CatalogRepository } from "../../repositories/catalog.repository.interface";

type Clock = () => number;

export const rescheduleAppointment =
  (
    repository: AppointmentsRepository,
    catalog: CatalogRepository,
    clock: Clock,
    interval: (
      start: number,
      durationMinutes: number,
    ) => Interval = appointmentInterval,
    allowed: typeof canChange = canChange,
  ) =>
  async (id: string, start: number) => {
    const appointment = await repository.get(id);
    if (!appointment) throw new UnknownAppointment();
    if (!allowed(appointment, clock())) throw new ChangeRejected();
    const worker = await catalog.getWorker(appointment.workerId);
    if (!worker) throw new InvalidBooking();
    const durationMinutes = (appointment.end - appointment.start) / 60_000;
    let moved: Interval;
    try {
      moved = interval(start, durationMinutes);
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking();
      throw error;
    }
    const timeZone = await catalog.timeZone();
    if (!fitsWorkingHours(moved, worker.hours, timeZone)) {
      throw new InvalidBooking();
    }
    const updated = await repository.reschedule(id, moved);
    if (!updated) throw new SlotTaken();
    return updated;
  };

export type RescheduleAppointment = ReturnType<typeof rescheduleAppointment>;
