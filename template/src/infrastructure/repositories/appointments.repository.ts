import { randomUUID } from "node:crypto";
import type {
  AppointmentsRepository,
  Reservation,
} from "../../application/repositories/appointments.repository.interface";
import {
  overlaps,
  type Appointment,
} from "../../entities/models/appointment";

export class MemoryAppointments implements AppointmentsRepository {
  private readonly schedule: Appointment[] = [];

  async reserve(booking: Reservation) {
    // No await between check and insert in this single-process adapter.
    if (
      this.schedule.some(
        (item) =>
          item.workerId === booking.workerId && overlaps(item, booking),
      )
    ) {
      return null;
    }
    const appointment = { ...booking, id: randomUUID() };
    this.schedule.push(appointment);
    return appointment;
  }

  async list(workerId: string) {
    return this.schedule.filter((item) => item.workerId === workerId);
  }
}
