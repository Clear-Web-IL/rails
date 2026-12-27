import {
  appointmentInterval,
  type Interval,
} from "@/src/modules/appointment-management/entities/appointment";
import {
  ChangeRejected,
  Forbidden,
  InvalidBooking,
  PastStart,
  SlotTaken,
  UnknownAppointment,
} from "@/src/core/errors";
import { appointmentAccess } from "@/src/modules/appointment-management/entities/access";
import { fitsWorkingHours, startsInFuture } from "@/src/modules/appointment-management/entities/calendar";
import { canChange } from "@/src/modules/appointment-management/entities/lifecycle";
import type { Principal } from "@/src/modules/authentication/public";
import type { AppointmentsRepository } from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";
import type { BookingCatalog } from "@/src/modules/appointment-management/application/repositories/booking-catalog.interface";
import {
  defaultSettings,
  type BusinessConfig,
} from "@/src/core/config";

type Clock = () => number;

export const rescheduleAppointment =
  (
    repository: AppointmentsRepository,
    catalog: BookingCatalog,
    clock: Clock,
    interval: (
      start: number,
      durationMinutes: number,
    ) => Interval = appointmentInterval,
    allowed: typeof canChange = canChange,
    config?: BusinessConfig,
  ) =>
  async (principal: Principal, id: string, start: number) => {
    const appointment = await repository.get(id);
    if (!appointment) throw new UnknownAppointment();
    const access = appointmentAccess(principal, appointment, clock());
    if (access === "hide") throw new UnknownAppointment();
    if (access === "deny") throw new Forbidden();
    const settings = config ? await config.settings() : defaultSettings;
    if (!settings.rescheduleEnabled)
      throw new ChangeRejected("reschedule_rejected");
    if (
      !allowed(
        appointment,
        clock(),
        settings.changeCutoffMinutes * 60_000,
      )
    ) {
      throw new ChangeRejected("reschedule_rejected");
    }
    const worker = await catalog.getWorker(appointment.workerId);
    if (!worker) throw new InvalidBooking("missing_catalog");
    const durationMinutes = (appointment.end - appointment.start) / 60_000;
    let moved: Interval;
    try {
      moved = interval(start, durationMinutes);
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking("invalid_start");
      throw error;
    }
    const timeZone = await catalog.timeZone();
    if (!fitsWorkingHours(moved, worker.hours, timeZone)) {
      throw new InvalidBooking("outside_hours");
    }
    if (!startsInFuture(moved.start, clock())) {
      throw new PastStart();
    }
    const updated = await repository.reschedule(id, moved);
    if (!updated) throw new SlotTaken();
    return updated;
  };

export type RescheduleAppointment = ReturnType<typeof rescheduleAppointment>;
