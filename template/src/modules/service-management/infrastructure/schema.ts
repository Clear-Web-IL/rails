import { sql } from "drizzle-orm";
import { check, integer, pgTable, text } from "drizzle-orm/pg-core";

export const services = pgTable(
  "services",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    nameHe: text("name_he").notNull().default(""),
    durationMinutes: integer("duration_minutes").notNull(),
    priceCents: integer("price_cents").notNull().default(0),
    image: text("image").notNull().default(""),
    description: text("description").notNull().default(""),
  },
  (table) => [
    check("services_duration_positive", sql`${table.durationMinutes} > 0`),
    check("services_price_nonnegative", sql`${table.priceCents} >= 0`),
  ],
);
