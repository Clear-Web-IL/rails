import { sql } from "drizzle-orm";
import { check, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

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
