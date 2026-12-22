import { pgTable, text } from "drizzle-orm/pg-core";

export { identities } from "../../modules/authentication/infrastructure/schema";
export {
  staffAssignments,
  workerHours,
  workers,
} from "../../modules/worker-management/infrastructure/schema";
export { services } from "../../modules/service-management/infrastructure/schema";
export { appointments } from "../../modules/appointment-management/infrastructure/schema";

export const business = pgTable("business", {
  id: text("id").primaryKey(),
  timeZone: text("time_zone").notNull(),
});
