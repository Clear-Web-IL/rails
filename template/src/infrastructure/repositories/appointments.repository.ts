import { randomUUID } from "node:crypto";
import type {
  AppointmentsRepository,
  Reservation,
} from "../../application/repositories/appointments.repository.interface";
import {
  booked,
  overlaps,
  type Appointment,
  type Interval,
} from "../../entities/models/appointment";

export class MemoryAppointments implements AppointmentsRepository {
  private readonly schedule: Appointment[] = [];

  async reserve(booking: Reservation) {
    // No await between check and insert in this single-process adapter.
    if (
      this.schedule.some(
        (item) =>
          booked(item) &&
          item.workerId === booking.workerId &&
          overlaps(item, booking),
      )
    ) {
      return null;
    }
    const appointment = { ...booking, id: randomUUID(), status: "booked" as const };
    this.schedule.push(appointment);
    return appointment;
  }

  async list(workerId: string) {
    return this.schedule.filter(
      (item) => item.workerId === workerId && booked(item),
    );
  }

  async get(id: string) {
    return this.schedule.find((item) => item.id === id) ?? null;
  }

  async cancel(id: string) {
    const index = this.schedule.findIndex((item) => item.id === id);
    const current = this.schedule[index];
    if (!current || !booked(current)) return null;
    const cancelled = { ...current, status: "cancelled" as const };
    this.schedule[index] = cancelled;
    return cancelled;
  }

  async reschedule(id: string, interval: Interval) {
    const index = this.schedule.findIndex((item) => item.id === id);
    const current = this.schedule[index];
    if (!current || !booked(current)) return null;
    if (
      this.schedule.some(
        (item) =>
          item.id !== id &&
          booked(item) &&
          item.workerId === current.workerId &&
          overlaps(item, interval),
      )
    ) {
      return null;
    }
    const moved = { ...current, ...interval };
    this.schedule[index] = moved;
    return moved;
  }
}
