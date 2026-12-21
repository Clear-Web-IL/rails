import { sql } from "drizzle-orm";
import {
  check,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const appointments = pgTable(
  "appointments",
  {
    id: uuid("id").primaryKey(),
    workerId: text("worker_id").notNull(),
    serviceId: text("service_id").notNull(),
    ownerId: text("owner_id"),
    status: text("status").notNull().default("booked"),
    startAt: timestamp("start_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true, mode: "date" }).notNull(),
  },
  (table) => [
    check("appointments_interval_ordered", sql`${table.startAt} < ${table.endAt}`),
    check(
      "appointments_status_allowed",
      sql`${table.status} in ('booked', 'cancelled')`,
    ),
  ],
);

export const business = pgTable("business", {
  id: text("id").primaryKey(),
  timeZone: text("time_zone").notNull(),
});

export const services = pgTable(
  "services",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
  },
  (table) => [
    check("services_duration_positive", sql`${table.durationMinutes} > 0`),
  ],
);

export const workers = pgTable("workers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
});

export const workerHours = pgTable(
  "worker_hours",
  {
    workerId: text("worker_id").notNull(),
    weekday: integer("weekday").notNull(),
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.workerId, table.weekday] }),
    check("worker_hours_weekday", sql`${table.weekday} between 1 and 7`),
    check(
      "worker_hours_interval",
      sql`${table.startMinute} >= 0 and ${table.endMinute} <= 1440 and ${table.startMinute} < ${table.endMinute}`,
    ),
  ],
);

export const identities = pgTable(
  "identities",
  {
    id: text("id").primaryKey(),
    role: text("role").notNull(),
    tokenHash: text("token_hash").notNull().unique(),
  },
  (table) => [
    check(
      "identities_role_allowed",
      sql`${table.role} in ('customer', 'worker', 'administrator')`,
    ),
  ],
);

export const staffAssignments = pgTable(
  "staff_assignments",
  {
    identityId: text("identity_id").notNull(),
    workerId: text("worker_id").notNull(),
  },
  (table) => [primaryKey({ columns: [table.identityId, table.workerId] })],
);
