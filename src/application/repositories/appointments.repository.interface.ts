import type {
  Appointment,
  AppointmentStatus,
} from "@/src/entities/models/appointment";

export type NewAppointment = Omit<Appointment, "id">;

export type AppointmentUpdate = {
  start?: number;
  end?: number;
  status?: AppointmentStatus;
};

export interface IAppointmentsRepository {
  list(): Promise<Appointment[]>;
  getById(id: string): Promise<Appointment | null>;
  listByWorkerId(workerId: string): Promise<Appointment[]>;
  listByOwnerId(ownerId: string): Promise<Appointment[]>;
  create(appointment: NewAppointment): Promise<Appointment>;
  update(id: string, update: AppointmentUpdate): Promise<Appointment | null>;
  delete(id: string): Promise<boolean>;
}
