import {
  appointmentInterval,
  type Interval,
} from "../../../entities/models/appointment";
import { SlotTaken } from "../../../entities/errors/appointment";
import type { AppointmentsRepository } from "../../repositories/appointments.repository.interface";

export const bookAppointment =
  (
    repository: AppointmentsRepository,
    interval: (start: number) => Interval = appointmentInterval,
  ) =>
  async (start: number) => {
    const appointment = await repository.reserve(interval(start));
    if (!appointment) throw new SlotTaken();
    return appointment;
  };

export type BookAppointment = ReturnType<typeof bookAppointment>;
