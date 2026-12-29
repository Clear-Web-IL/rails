import type {
  AppointmentUpdate,
  IAppointmentsRepository,
  NewAppointment,
} from "@/src/application/repositories/appointments.repository.interface";
import {
  appointmentSchema,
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
