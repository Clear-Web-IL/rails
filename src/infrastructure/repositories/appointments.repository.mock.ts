import type {
  AppointmentChangeResult,
  AppointmentUpdate,
  IAppointmentsRepository,
  NewAppointment,
} from "@/src/application/repositories/appointments.repository.interface";
import { ConflictError } from "@/src/entities/errors/common";
import {
  appointmentSchema,
  overlaps,
  type Appointment,
  type Interval,
} from "@/src/entities/models/appointment";

export class AppointmentsRepositoryMock implements IAppointmentsRepository {
  private readonly appointments: Map<string, Appointment>;

  constructor(appointments: Appointment[] = []) {
    this.appointments = new Map(
      appointments.map((appointment) => [
        appointment.id,
        appointmentSchema.parse(appointment),
      ]),
    );
  }

  async list(): Promise<Appointment[]> {
    return [...this.appointments.values()]
      .map((appointment) => ({ ...appointment }))
      .sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  }

  async getById(id: string): Promise<Appointment | null> {
    const appointment = this.appointments.get(id);
    return appointment ? { ...appointment } : null;
  }

  async listByWorkerId(workerId: string): Promise<Appointment[]> {
    return (await this.list()).filter(
      (appointment) => appointment.workerId === workerId,
    );
  }

  async listByOwnerId(ownerId: string): Promise<Appointment[]> {
    return (await this.list()).filter(
      (appointment) => appointment.ownerId === ownerId,
    );
  }

  async create(appointment: NewAppointment): Promise<Appointment> {
    if (this.hasBookedOverlap(appointment.workerId, appointment, null)) {
      throw new ConflictError("That time is no longer available");
    }
    return this.write(appointment);
  }

  async createIfAvailable(
    appointment: NewAppointment,
  ): Promise<Appointment | null> {
    if (this.hasBookedOverlap(appointment.workerId, appointment, null)) {
      return null;
    }
    return this.write(appointment);
  }

  private write(appointment: NewAppointment): Appointment {
    return this.store({ ...appointment, id: crypto.randomUUID() });
  }

  private store(appointment: Appointment): Appointment {
    const stored = appointmentSchema.parse(appointment);
    this.appointments.set(stored.id, stored);
    return { ...stored };
  }

  private unchangedBooking(expected: Appointment): AppointmentChangeResult {
    const current = this.appointments.get(expected.id);
    if (!current) {
      return null;
    }
    if (
      current.status !== "booked" ||
      expected.status !== "booked" ||
      current.ownerId !== expected.ownerId ||
      current.start !== expected.start ||
      current.end !== expected.end
    ) {
      return "changed";
    }
    return current;
  }

  async cancelIfUnchanged(
    expected: Appointment,
  ): Promise<AppointmentChangeResult> {
    const current = this.unchangedBooking(expected);
    if (!current || current === "changed") {
      return current;
    }
    return this.store({ ...current, status: "cancelled" });
  }

  async rescheduleIfAvailable(
    expected: Appointment,
    interval: Interval,
  ): Promise<AppointmentChangeResult | "conflict"> {
    const current = this.unchangedBooking(expected);
    if (!current || current === "changed") {
      return current;
    }
    if (this.hasBookedOverlap(current.workerId, interval, current.id)) {
      return "conflict";
    }
    return this.store({ ...current, start: interval.start, end: interval.end });
  }

  private hasBookedOverlap(
    workerId: string,
    interval: { start: number; end: number },
    ignoreId: string | null,
  ): boolean {
    for (const appointment of this.appointments.values()) {
      if (appointment.workerId !== workerId || appointment.status !== "booked") {
        continue;
      }
      if (ignoreId && appointment.id === ignoreId) {
        continue;
      }
      if (overlaps(appointment, interval)) {
        return true;
      }
    }
    return false;
  }

  async update(
    id: string,
    update: AppointmentUpdate,
  ): Promise<Appointment | null> {
    const current = this.appointments.get(id);
    if (!current) {
      return null;
    }

    return this.store({ ...current, ownerId: update.ownerId });
  }

  async delete(id: string): Promise<boolean> {
    return this.appointments.delete(id);
  }
}
