import { eq } from "drizzle-orm";
import type { BusinessConfig } from "../core/config";
import type { Database } from "../core/database";
import { business } from "./db/schema";

export class MemoryBusinessConfig implements BusinessConfig {
  constructor(private readonly zone = "Asia/Jerusalem") {}

  async timeZone() {
    return this.zone;
  }
}

export class PostgresBusinessConfig implements BusinessConfig {
  constructor(private readonly database: Database) {}

  async timeZone() {
    const [row] = await this.database.db
      .select()
      .from(business)
      .where(eq(business.id, "default"));
    if (!row) throw new Error("Business time zone is not configured.");
    return row.timeZone;
  }
}
