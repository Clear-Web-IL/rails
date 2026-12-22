import { sql } from "drizzle-orm";
import { check, pgTable, text } from "drizzle-orm/pg-core";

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
