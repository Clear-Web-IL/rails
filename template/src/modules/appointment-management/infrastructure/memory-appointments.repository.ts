import { randomUUID } from "node:crypto";
import type {
  AppointmentsRepository,
  Reservation,
} from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";
import {
  booked,
  overlaps,
  type Appointment,
  type Interval,
} from "@/src/modules/appointment-management/entities/appointment";

function byStart(a: Appointment, b: Appointment) {
  return a.start - b.start || a.id.localeCompare(b.id);
}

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

  async listOwned(ownerId: string) {
    return this.schedule.filter((item) => item.ownerId === ownerId).sort(byStart);
  }

  async listAssigned(workerIds: readonly string[]) {
    return this.schedule
      .filter((item) => workerIds.includes(item.workerId))
      .sort(byStart);
  }

  async listAll() {
    return [...this.schedule].sort(byStart);
  }

  async listSchedule(workerId: string, from: number, to: number) {
    return this.schedule
      .filter(
        (item) =>
          item.workerId === workerId && item.start >= from && item.start < to,
      )
      .sort(byStart);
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

  async transferOwner(id: string, ownerId: string) {
    const index = this.schedule.findIndex((item) => item.id === id);
    const current = this.schedule[index];
    if (!current || !booked(current)) return null;
    const transferred = { ...current, ownerId };
    this.schedule[index] = transferred;
    return transferred;
  }
}
