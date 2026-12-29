import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import {
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { Appointment } from "@/src/entities/models/appointment";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";

export type IGetAppointmentUseCase = ReturnType<typeof getAppointmentUseCase>;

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

export const getAppointmentUseCase =
  (appointmentsRepository: IAppointmentsRepository) =>
  async (principal: Principal, id: string): Promise<Appointment> => {
    const appointment = await appointmentsRepository.getById(id);
    if (!appointment) {
      throw new NotFoundError("Appointment not found");
    }
    if (!canManage(principal, appointment)) {
      throw new AuthorizationError("Cannot view this appointment");
    }
    return appointment;
  };
