import {
  Forbidden,
  UnknownAppointment,
} from "@/src/core/errors";
import { appointmentAccess } from "@/src/modules/appointment-management/entities/access";
import type { Principal } from "@/src/modules/authentication/public";
import type { AppointmentsRepository } from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";

export const getAppointment =
  (repository: AppointmentsRepository, clock: () => number = () => 0) =>
  async (principal: Principal, id: string) => {
    const appointment = await repository.get(id);
    if (!appointment) throw new UnknownAppointment();
    const access = appointmentAccess(principal, appointment, clock());
    if (access === "hide") throw new UnknownAppointment();
    if (access === "deny") throw new Forbidden();
    return appointment;
  };

export type GetAppointment = ReturnType<typeof getAppointment>;
