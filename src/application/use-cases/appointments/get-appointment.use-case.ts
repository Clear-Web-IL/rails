import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import {
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { Appointment } from "@/src/entities/models/appointment";
import {
  canManageAppointment,
  type Principal,
} from "@/src/entities/models/principal";

export type IGetAppointmentUseCase = ReturnType<typeof getAppointmentUseCase>;

export const getAppointmentUseCase =
  (appointmentsRepository: IAppointmentsRepository) =>
  async (principal: Principal, id: string): Promise<Appointment> => {
    const appointment = await appointmentsRepository.getById(id);
    if (!appointment) {
      throw new NotFoundError("Appointment not found");
    }
    if (!canManageAppointment(principal, appointment)) {
      throw new AuthorizationError("Cannot view this appointment");
    }
    return appointment;
  };
