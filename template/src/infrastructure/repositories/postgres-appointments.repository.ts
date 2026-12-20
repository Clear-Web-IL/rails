import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import type {
  AppointmentsRepository,
  Reservation,
} from "../../application/repositories/appointments.repository.interface";
import type { Appointment } from "../../entities/models/appointment";
import type { Database } from "../db/connection";
import { appointments } from "../db/schema";

function hasCode(error: unknown, code: string) {
  let current = error;
  while (current && typeof current === "object") {
    if ("code" in current && current.code === code) return true;
    current = "cause" in current ? current.cause : undefined;
  }
  return false;
}

function present(row: typeof appointments.$inferSelect): Appointment {
  return {
    id: row.id,
    workerId: row.workerId,
    serviceId: row.serviceId,
    start: row.startAt.getTime(),
    end: row.endAt.getTime(),
  };
}

export class PostgresAppointments implements AppointmentsRepository {
  constructor(private readonly database: Database) {}

  async reserve(booking: Reservation) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const appointment: Appointment = { ...booking, id: randomUUID() };
      try {
        // Serialize writers for one worker, then let the exclusion constraint
        // reject overlaps. The advisory lock is released with the transaction.
        await this.database.db.transaction(async (tx) => {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${booking.workerId}, 0))`,
          );
          await tx.insert(appointments).values({
            id: appointment.id,
            workerId: booking.workerId,
            serviceId: booking.serviceId,
            startAt: new Date(booking.start),
            endAt: new Date(booking.end),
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

  async list(workerId: string) {
    const rows = await this.database.db
      .select()
      .from(appointments)
      .where(eq(appointments.workerId, workerId));
    return rows.map(present);
  }
}
