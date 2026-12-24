import { randomUUID } from "node:crypto";
import { and, asc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import type {
  AppointmentsRepository,
  Reservation,
} from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";
import type {
  Appointment,
  Interval,
} from "@/src/modules/appointment-management/entities/appointment";
import type { Database } from "@/src/core/database";
import { appointments } from "@/src/modules/appointment-management/infrastructure/schema";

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
    ownerId: row.ownerId,
    status: row.status === "cancelled" ? "cancelled" : "booked",
    start: row.startAt.getTime(),
    end: row.endAt.getTime(),
  };
}

export class PostgresAppointments implements AppointmentsRepository {
  constructor(private readonly database: Database) {}

  async reserve(booking: Reservation) {
    for (let attempt = 0; attempt < 5; attempt++) {
      const appointment: Appointment = {
        ...booking,
        id: randomUUID(),
        status: "booked",
      };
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
            ownerId: booking.ownerId,
            status: "booked",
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
      .where(
        and(eq(appointments.workerId, workerId), eq(appointments.status, "booked")),
      );
    return rows.map(present);
  }

  async listOwned(ownerId: string) {
    const rows = await this.database.db
      .select()
      .from(appointments)
      .where(eq(appointments.ownerId, ownerId))
      .orderBy(asc(appointments.startAt), asc(appointments.id));
    return rows.map(present);
  }

  async listAssigned(workerIds: readonly string[]) {
    if (workerIds.length === 0) return [];
    const rows = await this.database.db
      .select()
      .from(appointments)
      .where(inArray(appointments.workerId, [...workerIds]))
      .orderBy(asc(appointments.startAt), asc(appointments.id));
    return rows.map(present);
  }

  async listAll() {
    const rows = await this.database.db
      .select()
      .from(appointments)
      .orderBy(asc(appointments.startAt), asc(appointments.id));
    return rows.map(present);
  }

  async listSchedule(workerId: string, from: number, to: number) {
    const rows = await this.database.db
      .select()
      .from(appointments)
      .where(
        and(
          eq(appointments.workerId, workerId),
          gte(appointments.startAt, new Date(from)),
          lt(appointments.startAt, new Date(to)),
        ),
      )
      .orderBy(asc(appointments.startAt), asc(appointments.id));
    return rows.map(present);
  }

  async get(id: string) {
    const [row] = await this.database.db
      .select()
      .from(appointments)
      .where(eq(appointments.id, id));
    return row ? present(row) : null;
  }

  async cancel(id: string) {
    const [row] = await this.database.db
      .update(appointments)
      .set({ status: "cancelled" })
      .where(and(eq(appointments.id, id), eq(appointments.status, "booked")))
      .returning();
    return row ? present(row) : null;
  }

  async reschedule(id: string, interval: Interval) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.database.db.transaction(async (tx) => {
          const [current] = await tx
            .select()
            .from(appointments)
            .where(eq(appointments.id, id));
          if (!current || current.status !== "booked") return null;
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${current.workerId}, 0))`,
          );
          const [row] = await tx
            .update(appointments)
            .set({
              startAt: new Date(interval.start),
              endAt: new Date(interval.end),
            })
            .where(
              and(eq(appointments.id, id), eq(appointments.status, "booked")),
            )
            .returning();
          return row ? present(row) : null;
        });
      } catch (error) {
        if (hasCode(error, "23P01")) return null;
        if (hasCode(error, "40P01") && attempt < 4) continue;
        throw error;
      }
    }
    throw new Error("Could not reschedule the appointment.");
  }

  async transferOwner(id: string, ownerId: string) {
    const [row] = await this.database.db
      .update(appointments)
      .set({ ownerId })
      .where(and(eq(appointments.id, id), eq(appointments.status, "booked")))
      .returning();
    return row ? present(row) : null;
  }
}
