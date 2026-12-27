import {
  appointmentInterval,
  type Interval,
} from "@/src/modules/appointment-management/entities/appointment";
import {
  Forbidden,
  InvalidBooking,
  PastStart,
  SlotTaken,
} from "@/src/core/errors";
import { bookingOwner, canBook } from "@/src/modules/appointment-management/entities/access";
import { isGuest } from "@/src/modules/authentication/public";
import { fitsWorkingHours, startsInFuture } from "@/src/modules/appointment-management/entities/calendar";
import type { Principal } from "@/src/modules/authentication/public";
import type { AppointmentsRepository } from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";
import type { BookingCatalog } from "@/src/modules/appointment-management/application/repositories/booking-catalog.interface";
import {
  defaultSettings,
  type BusinessConfig,
} from "@/src/core/config";

export type BookingRequest = {
  start: number;
  serviceId: string;
  workerId: string;
};

type Clock = () => number;

export const bookAppointment =
  (
    repository: AppointmentsRepository,
    catalog: BookingCatalog,
    interval: (
      start: number,
      durationMinutes: number,
    ) => Interval = appointmentInterval,
    config?: BusinessConfig,
    clock: Clock = () => 0,
  ) =>
  async (principal: Principal, request: BookingRequest) => {
    if (!canBook(principal, request.workerId)) throw new Forbidden();
    const settings = config ? await config.settings() : defaultSettings;
    if (!settings.bookingEnabled) throw new InvalidBooking("booking_disabled");
    if (isGuest(principal) && !settings.guestBookingEnabled) {
      throw new Forbidden();
    }
    const service = await catalog.getService(request.serviceId);
    const worker = await catalog.getWorker(request.workerId);
    if (!service || !worker) throw new InvalidBooking("missing_catalog");
    if (settings.workerMode === "single") {
      const [primary] = [...(await catalog.listWorkers())].sort((a, b) =>
        a.id.localeCompare(b.id),
      );
      if (!primary || primary.id !== worker.id)
        throw new InvalidBooking("worker_mode");
    }
    let reserved: Interval;
    try {
      reserved = interval(request.start, service.durationMinutes);
    } catch (error) {
      if (error instanceof RangeError) throw new InvalidBooking("invalid_start");
      throw error;
    }
    const timeZone = await catalog.timeZone();
    if (!fitsWorkingHours(reserved, worker.hours, timeZone)) {
      throw new InvalidBooking("outside_hours");
    }
    if (!startsInFuture(reserved.start, clock())) {
      throw new PastStart();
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
