import { pgTable, text } from "drizzle-orm/pg-core";

export const customers = pgTable("customers", {
  id: text("id").primaryKey(),
  displayName: text("display_name").notNull(),
  phone: text("phone").notNull().default(""),
});
