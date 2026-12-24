import type {
  Appointment,
  Interval,
} from "@/src/modules/appointment-management/entities/appointment";

export type Reservation = Interval & {
  readonly workerId: string;
  readonly serviceId: string;
  readonly ownerId: string | null;
};

export interface AppointmentsRepository {
  // Check and save together. A conflict leaves the schedule untouched.
  reserve(booking: Reservation): Promise<Appointment | null>;
  list(workerId: string): Promise<Appointment[]>;
  listOwned(ownerId: string): Promise<Appointment[]>;
  listAssigned(workerIds: readonly string[]): Promise<Appointment[]>;
  listAll(): Promise<Appointment[]>;
  listSchedule(
    workerId: string,
    from: number,
    to: number,
  ): Promise<Appointment[]>;
  get(id: string): Promise<Appointment | null>;
  cancel(id: string): Promise<Appointment | null>;
  reschedule(id: string, interval: Interval): Promise<Appointment | null>;
  transferOwner(id: string, ownerId: string): Promise<Appointment | null>;
}
