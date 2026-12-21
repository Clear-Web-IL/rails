import type {
  Appointment,
  Interval,
} from "../../entities/models/appointment";

export type Reservation = Interval & {
  readonly workerId: string;
  readonly serviceId: string;
};

export interface AppointmentsRepository {
  // Check and save together. A conflict leaves the schedule untouched.
  reserve(booking: Reservation): Promise<Appointment | null>;
  list(workerId: string): Promise<Appointment[]>;
  get(id: string): Promise<Appointment | null>;
  cancel(id: string): Promise<Appointment | null>;
  reschedule(id: string, interval: Interval): Promise<Appointment | null>;
}
