import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import {
  AuthorizationError,
  BookingRuleError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import { isOpenSlot, openSlots } from "@/src/entities/models/availability";
import {
  appointmentInterval,
  type Appointment,
  type RescheduleAppointment,
} from "@/src/entities/models/appointment";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";
import { calendarDateInTimeZone } from "@/src/entities/models/zoned-time";

export type IRescheduleAppointmentUseCase = ReturnType<
  typeof rescheduleAppointmentUseCase
>;

function canManage(
  principal: Principal,
  appointment: Appointment,
): boolean {
  return (
    canAdminister(principal) ||
    appointment.ownerId === principal.id ||
    principal.workerIds.includes(appointment.workerId)
  );
}

export const rescheduleAppointmentUseCase =
  (
    appointmentsRepository: IAppointmentsRepository,
    workersRepository: IWorkersRepository,
    servicesRepository: IServicesRepository,
    settingsRepository: ISettingsRepository,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    id: string,
    input: RescheduleAppointment,
  ): Promise<Appointment> => {
    const settings = await settingsRepository.get();
    if (!settings.rescheduleEnabled) {
      throw new BookingRuleError("Reschedule is disabled");
    }

    const appointment = await appointmentsRepository.getById(id);
    if (!appointment) {
      throw new NotFoundError("Appointment not found");
    }
    if (!canManage(principal, appointment)) {
      throw new AuthorizationError("Cannot reschedule this appointment");
    }
    if (appointment.status !== "booked") {
      throw new BookingRuleError("Only booked appointments can be rescheduled");
    }
    if (
      appointment.start - clockService.now() <
      settings.changeCutoffMinutes * 60_000
    ) {
      throw new BookingRuleError("Reschedule cutoff has passed");
    }

    const worker = await workersRepository.getById(appointment.workerId);
    if (!worker) {
      throw new NotFoundError("Worker not found");
    }
    const service = await servicesRepository.getById(appointment.serviceId);
    if (!service) {
      throw new NotFoundError("Service not found");
    }

    const interval = appointmentInterval(input.start, service.durationMinutes);
    if (interval.start < clockService.now()) {
      throw new BookingRuleError("Cannot reschedule to a time in the past");
    }

    const booked = (
      await appointmentsRepository.listByWorkerId(appointment.workerId)
    ).filter(
      (entry) => entry.status === "booked" && entry.id !== appointment.id,
    );
    const slots = openSlots({
      date: calendarDateInTimeZone(input.start, settings.timeZone),
      timeZone: settings.timeZone,
      worker,
      durationMinutes: service.durationMinutes,
      now: clockService.now(),
      booked,
    });
    if (!isOpenSlot(slots, input.start)) {
      throw new ConflictError("That time is no longer available");
    }

    const updated = await appointmentsRepository.rescheduleIfAvailable(
      id,
      interval.start,
      interval.end,
    );
    if (updated === "conflict") {
      throw new ConflictError("That time is no longer available");
    }
    if (!updated) {
      throw new NotFoundError("Appointment not found");
    }
    return updated;
  };
