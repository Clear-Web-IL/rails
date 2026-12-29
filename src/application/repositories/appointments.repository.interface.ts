import type { Appointment, Interval } from "@/src/entities/models/appointment";

export type NewAppointment = Omit<Appointment, "id">;
export type AppointmentUpdate = Pick<Appointment, "ownerId">;
export type AppointmentChangeResult = Appointment | null | "changed";

export interface IAppointmentsRepository {
  list(): Promise<Appointment[]>;
  getById(id: string): Promise<Appointment | null>;
  listByWorkerId(workerId: string): Promise<Appointment[]>;
  listByOwnerId(ownerId: string): Promise<Appointment[]>;
  create(appointment: NewAppointment): Promise<Appointment>;
  createIfAvailable(appointment: NewAppointment): Promise<Appointment | null>;
  update(id: string, update: AppointmentUpdate): Promise<Appointment | null>;
  // Compare the observed booking state and apply the change atomically.
  cancelIfUnchanged(expected: Appointment): Promise<AppointmentChangeResult>;
  rescheduleIfAvailable(
    expected: Appointment,
    interval: Interval,
  ): Promise<AppointmentChangeResult | "conflict">;
  delete(id: string): Promise<boolean>;
}
