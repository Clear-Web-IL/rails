import { InvalidBooking } from "@/src/core/errors";
import type { Interval } from "@/src/modules/appointment-management/entities/appointment";
import { appointmentAccess } from "@/src/modules/appointment-management/entities/access";
import { availableSlots } from "@/src/modules/appointment-management/entities/calendar";
import type { Principal } from "@/src/modules/authentication/public";
import type { Hours } from "@/src/modules/worker-management/public";
import type { AppointmentsRepository } from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";
import type { BookingCatalog } from "@/src/modules/appointment-management/application/repositories/booking-catalog.interface";
import {
  defaultSettings,
  type BusinessConfig,
} from "@/src/core/config";

type Clock = () => number;

export type AvailabilityRequest = {
  serviceId: string;
  workerId: string;
  date: string;
  excludeAppointmentId?: string;
};

type SlotFinder = (input: {
  date: string;
  durationMinutes: number;
  hours: readonly Hours[];
  timeZone: string;
  booked: readonly Interval[];
  now?: number;
}) => Interval[];

export const listAvailability =
  (
    repository: AppointmentsRepository,
    catalog: BookingCatalog,
    slots: SlotFinder = availableSlots,
    config?: BusinessConfig,
    clock?: Clock,
  ) =>
  async (request: AvailabilityRequest, principal?: Principal | null) => {
    const settings = config ? await config.settings() : defaultSettings;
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
    try {
      const booked = await repository.list(worker.id);
      const excluded =
        request.excludeAppointmentId && principal
          ? booked.find((item) => item.id === request.excludeAppointmentId)
          : undefined;
      const visible =
        principal &&
        excluded &&
        appointmentAccess(principal, excluded, clock?.() ?? 0) === "allow"
          ? booked.filter((item) => item.id !== excluded.id)
          : booked;
      return slots({
        date: request.date,
        durationMinutes: service.durationMinutes,
        hours: worker.hours,
        timeZone: await catalog.timeZone(),
        booked: visible,
        ...(clock ? { now: clock() } : {}),
      });
    } catch (error) {
      if (error instanceof RangeError)
        throw new InvalidBooking("invalid_availability");
      throw error;
    }
  };

export type ListAvailability = ReturnType<typeof listAvailability>;
