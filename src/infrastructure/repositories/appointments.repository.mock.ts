import type {
  AppointmentUpdate,
  IAppointmentsRepository,
  NewAppointment,
} from "@/src/application/repositories/appointments.repository.interface";
import {
  appointmentSchema,
  overlaps,
  type Appointment,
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
    return [...this.appointments.values()].sort(
      (a, b) => a.start - b.start || a.id.localeCompare(b.id),
    );
  }

  async getById(id: string): Promise<Appointment | null> {
    return this.appointments.get(id) ?? null;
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
    const created = appointmentSchema.parse({
      ...appointment,
      id: crypto.randomUUID(),
    });
    this.appointments.set(created.id, created);
    return created;
  }

  async createIfAvailable(
    appointment: NewAppointment,
  ): Promise<Appointment | null> {
    if (this.hasBookedOverlap(appointment.workerId, appointment, null)) {
      return null;
    }
    const created = appointmentSchema.parse({
      ...appointment,
      id: crypto.randomUUID(),
    });
    this.appointments.set(created.id, created);
    return created;
  }

  async rescheduleIfAvailable(
    id: string,
    start: number,
    end: number,
  ): Promise<Appointment | null | "conflict"> {
    const current = this.appointments.get(id);
    if (!current) {
      return null;
    }
    if (this.hasBookedOverlap(current.workerId, { start, end }, current.id)) {
      return "conflict";
    }
    const updated = appointmentSchema.parse({
      ...current,
      start,
      end,
    });
    this.appointments.set(id, updated);
    return updated;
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

    const updated = appointmentSchema.parse({
      ...current,
      ...update,
    });
    this.appointments.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.appointments.delete(id);
  }
}
