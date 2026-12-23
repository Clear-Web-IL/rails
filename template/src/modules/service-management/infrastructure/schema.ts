import { sql } from "drizzle-orm";
import { check, integer, pgTable, text } from "drizzle-orm/pg-core";

export const services = pgTable(
  "services",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    nameHe: text("name_he").notNull().default(""),
    durationMinutes: integer("duration_minutes").notNull(),
  },
  (table) => [
    check("services_duration_positive", sql`${table.durationMinutes} > 0`),
  ],
);
