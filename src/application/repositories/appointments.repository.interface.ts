import type {
  Appointment,
  AppointmentStatus,
} from "@/src/entities/models/appointment";

export type NewAppointment = Omit<Appointment, "id">;

export type AppointmentUpdate = {
  start?: number;
  end?: number;
  status?: AppointmentStatus;
  ownerId?: string | null;
};

export interface IAppointmentsRepository {
  list(): Promise<Appointment[]>;
  getById(id: string): Promise<Appointment | null>;
  listByWorkerId(workerId: string): Promise<Appointment[]>;
  listByOwnerId(ownerId: string): Promise<Appointment[]>;
  create(appointment: NewAppointment): Promise<Appointment>;
  createIfAvailable(appointment: NewAppointment): Promise<Appointment | null>;
  update(id: string, update: AppointmentUpdate): Promise<Appointment | null>;
  rescheduleIfAvailable(
    id: string,
    start: number,
    end: number,
  ): Promise<Appointment | null | "conflict">;
  delete(id: string): Promise<boolean>;
}
