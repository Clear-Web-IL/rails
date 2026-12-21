import {
  ChangeRejected,
  Forbidden,
  UnknownAppointment,
} from "../../../entities/errors/appointment";
import { appointmentAccess } from "../../../entities/models/access";
import { canChange } from "../../../entities/models/lifecycle";
import type { Principal } from "../../../entities/models/principal";
import type { AppointmentsRepository } from "../../repositories/appointments.repository.interface";

export type Clock = () => number;

export const cancelAppointment =
  (
    repository: AppointmentsRepository,
    clock: Clock,
    allowed: typeof canChange = canChange,
  ) =>
  async (principal: Principal, id: string) => {
    const appointment = await repository.get(id);
    if (!appointment) throw new UnknownAppointment();
    const access = appointmentAccess(principal, appointment);
    if (access === "hide") throw new UnknownAppointment();
    if (access === "deny") throw new Forbidden();
    if (!allowed(appointment, clock())) throw new ChangeRejected();
    const cancelled = await repository.cancel(id);
    if (!cancelled) throw new ChangeRejected();
    return cancelled;
  };

export type CancelAppointment = ReturnType<typeof cancelAppointment>;
