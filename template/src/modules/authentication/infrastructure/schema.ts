import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  integer,
  pgTable,
  text,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const identities = pgTable(
  "identities",
  {
    id: text("id").primaryKey(),
    role: text("role").notNull(),
    tokenHash: text("token_hash").unique(),
    email: text("email").unique(),
    passwordHash: text("password_hash"),
    guest: boolean("guest").notNull().default(false),
    lastSeenAt: bigint("last_seen_at", { mode: "number" }),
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

export const identifiers = pgTable(
  "identity_identifiers",
  {
    id: text("id").primaryKey(),
    identityId: text("identity_id").notNull(),
    kind: text("kind").notNull(),
    value: text("value").notNull(),
    verifiedAt: bigint("verified_at", { mode: "number" }),
  },
  (table) => [
    check(
      "identity_identifiers_kind_allowed",
      sql`${table.kind} in ('email', 'phone')`,
    ),
    uniqueIndex("identity_identifiers_value_unique").on(table.kind, table.value),
  ],
);

export const otpChallenges = pgTable("otp_challenges", {
  id: text("id").primaryKey(),
  kind: text("kind").notNull(),
  value: text("value").notNull(),
  purpose: text("purpose").notNull(),
  codeHash: text("code_hash").notNull(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
  attempts: integer("attempts").notNull().default(0),
  consumedAt: bigint("consumed_at", { mode: "number" }),
});

export const verifications = pgTable("identity_verifications", {
  tokenHash: text("token_hash").primaryKey(),
  kind: text("kind").notNull(),
  value: text("value").notNull(),
  purpose: text("purpose").notNull(),
  expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
  usedAt: bigint("used_at", { mode: "number" }),
});
