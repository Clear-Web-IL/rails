import { randomUUID } from "node:crypto";
import type { AppointmentsRepository } from "../../application/repositories/appointments.repository.interface";
import {
  overlaps,
  type Appointment,
  type Interval,
} from "../../entities/models/appointment";

export class MemoryAppointments implements AppointmentsRepository {
  private readonly schedule: Appointment[] = [];

  async reserve(interval: Interval) {
    // No await between check and insert in this single-process adapter.
    if (this.schedule.some((item) => overlaps(item, interval))) return null;
    const appointment = { ...interval, id: randomUUID() };
    this.schedule.push(appointment);
    return appointment;
  }
}
