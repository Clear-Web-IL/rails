import { appointmentInterval } from "../../../entities/models/appointment";
import { SlotTaken } from "../../../entities/errors/appointment";
import type { AppointmentsRepository } from "../../repositories/appointments.repository.interface";

export const bookAppointment =
  (repository: AppointmentsRepository) => async (start: number) => {
    const appointment = await repository.reserve(appointmentInterval(start));
    if (!appointment) throw new SlotTaken();
    return appointment;
  };

export type BookAppointment = ReturnType<typeof bookAppointment>;
