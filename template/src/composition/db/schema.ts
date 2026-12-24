import { boolean, integer, pgTable, text } from "drizzle-orm/pg-core";

export {
  identities,
  identifiers,
  otpChallenges,
  recoveries,
  sessions,
  verifications,
} from "@/src/modules/authentication/infrastructure/schema";
export { customers } from "@/src/modules/customer-management/infrastructure/schema";
export {
  staffAssignments,
  workerHours,
  workers,
} from "@/src/modules/worker-management/infrastructure/schema";
export { services } from "@/src/modules/service-management/infrastructure/schema";
export { appointments } from "@/src/modules/appointment-management/infrastructure/schema";

export const business = pgTable("business", {
  id: text("id").primaryKey(),
  timeZone: text("time_zone").notNull(),
  bookingEnabled: boolean("booking_enabled").notNull().default(true),
  cancellationEnabled: boolean("cancellation_enabled").notNull().default(true),
  rescheduleEnabled: boolean("reschedule_enabled").notNull().default(true),
  changeCutoffMinutes: integer("change_cutoff_minutes").notNull().default(0),
  workerMode: text("worker_mode").notNull().default("multiple"),
  guestBookingEnabled: boolean("guest_booking_enabled").notNull().default(true),
  guestRetentionDays: integer("guest_retention_days").notNull().default(30),
});
