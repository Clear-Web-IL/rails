import {
  ChangeRejected,
  UnknownAppointment,
} from "../../../entities/errors/appointment";
import { canChange } from "../../../entities/models/lifecycle";
import type { AppointmentsRepository } from "../../repositories/appointments.repository.interface";

export type Clock = () => number;

export const cancelAppointment =
  (
    repository: AppointmentsRepository,
    clock: Clock,
    allowed: typeof canChange = canChange,
  ) =>
  async (id: string) => {
    const appointment = await repository.get(id);
    if (!appointment) throw new UnknownAppointment();
    if (!allowed(appointment, clock())) throw new ChangeRejected();
    const cancelled = await repository.cancel(id);
    if (!cancelled) throw new ChangeRejected();
    return cancelled;
  };

export type CancelAppointment = ReturnType<typeof cancelAppointment>;
