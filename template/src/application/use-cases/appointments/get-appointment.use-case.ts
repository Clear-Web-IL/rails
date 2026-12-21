import {
  Forbidden,
  UnknownAppointment,
} from "../../../entities/errors/appointment";
import { appointmentAccess } from "../../../entities/models/access";
import type { Principal } from "../../../entities/models/principal";
import type { AppointmentsRepository } from "../../repositories/appointments.repository.interface";

export const getAppointment =
  (repository: AppointmentsRepository) =>
  async (principal: Principal, id: string) => {
    const appointment = await repository.get(id);
    if (!appointment) throw new UnknownAppointment();
    const access = appointmentAccess(principal, appointment);
    if (access === "hide") throw new UnknownAppointment();
    if (access === "deny") throw new Forbidden();
    return appointment;
  };

export type GetAppointment = ReturnType<typeof getAppointment>;
