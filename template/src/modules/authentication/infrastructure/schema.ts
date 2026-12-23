import { sql } from "drizzle-orm";
import { bigint, check, pgTable, text } from "drizzle-orm/pg-core";

export const identities = pgTable(
  "identities",
  {
    id: text("id").primaryKey(),
    role: text("role").notNull(),
    tokenHash: text("token_hash").unique(),
    email: text("email").unique(),
    passwordHash: text("password_hash"),
  },
  (table) => [
    check(
      "identities_role_allowed",
      sql`${table.role} in ('customer', 'worker', 'administrator')`,
    ),
  ],
);

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  identityId: text("identity_id").notNull(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
});

export const recoveries = pgTable("recoveries", {
  tokenHash: text("token_hash").primaryKey(),
  identityId: text("identity_id").notNull(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
  usedAt: bigint("used_at", { mode: "number" }),
});
