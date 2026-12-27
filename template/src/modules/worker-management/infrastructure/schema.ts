import { sql } from "drizzle-orm";
import {
  check,
  integer,
  pgTable,
  primaryKey,
  text,
} from "drizzle-orm/pg-core";

export const workers = pgTable("workers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  nameHe: text("name_he").notNull().default(""),
  phone: text("phone").notNull().default(""),
  image: text("image").notNull().default(""),
  bio: text("bio").notNull().default(""),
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

export const staffAssignments = pgTable(
  "staff_assignments",
  {
    identityId: text("identity_id").notNull(),
    workerId: text("worker_id").notNull(),
  },
  (table) => [primaryKey({ columns: [table.identityId, table.workerId] })],
);
