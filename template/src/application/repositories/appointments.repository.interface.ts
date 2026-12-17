import type { Appointment, Interval } from "../../entities/models/appointment";

export interface AppointmentsRepository {
  // Check and save together. A conflict leaves the schedule untouched.
  reserve(interval: Interval): Promise<Appointment | null>;
}
