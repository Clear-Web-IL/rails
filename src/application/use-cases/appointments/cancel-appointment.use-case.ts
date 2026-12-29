import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import {
  AuthorizationError,
  BookingRuleError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { Appointment } from "@/src/entities/models/appointment";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";

export type ICancelAppointmentUseCase = ReturnType<
  typeof cancelAppointmentUseCase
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

export const cancelAppointmentUseCase =
  (
    appointmentsRepository: IAppointmentsRepository,
    settingsRepository: ISettingsRepository,
    clockService: IClockService,
  ) =>
  async (principal: Principal, id: string): Promise<Appointment> => {
    const settings = await settingsRepository.get();
    if (!settings.cancellationEnabled) {
      throw new BookingRuleError("Cancellation is disabled");
    }

    const appointment = await appointmentsRepository.getById(id);
    if (!appointment) {
      throw new NotFoundError("Appointment not found");
    }
    if (!canManage(principal, appointment)) {
      throw new AuthorizationError("Cannot cancel this appointment");
    }
    if (appointment.status === "cancelled") {
      return appointment;
    }
    if (
      appointment.start - clockService.now() <
      settings.changeCutoffMinutes * 60_000
    ) {
      throw new BookingRuleError("Cancellation cutoff has passed");
    }

    const cancelled = await appointmentsRepository.update(id, {
      status: "cancelled",
    });
    if (!cancelled) {
      throw new NotFoundError("Appointment not found");
    }
    return cancelled;
  };
