import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import type { AppointmentsRepository } from "../../application/repositories/appointments.repository.interface";
import type { Appointment, Interval } from "../../entities/models/appointment";
import type { Database } from "../db/connection";
import { appointments } from "../db/schema";

const defaultWorker = "default";

function hasCode(error: unknown, code: string) {
  let current = error;
  while (current && typeof current === "object") {
    if ("code" in current && current.code === code) return true;
    current = "cause" in current ? current.cause : undefined;
  }
  return false;
}

export class PostgresAppointments implements AppointmentsRepository {
  constructor(private readonly database: Database) {}

  async reserve(interval: Interval) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const appointment: Appointment = { ...interval, id: randomUUID() };
      try {
        // Serialize writers for one worker, then let the exclusion constraint
        // reject overlaps. The advisory lock is released with the transaction.
        await this.database.db.transaction(async (tx) => {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${defaultWorker}, 0))`,
          );
          await tx.insert(appointments).values({
            id: appointment.id,
            workerId: defaultWorker,
            startAt: new Date(interval.start),
            endAt: new Date(interval.end),
          });
        });
        return appointment;
      } catch (error) {
        if (hasCode(error, "23P01")) return null;
        if (hasCode(error, "40P01") && attempt < 4) continue;
        throw error;
      }
    }
    throw new Error("Could not reserve the appointment.");
  }
}
