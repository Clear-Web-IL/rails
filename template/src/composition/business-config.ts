import { eq } from "drizzle-orm";
import {
  defaultSettings,
  type BusinessConfig,
  type CapabilitySettings,
} from "@/src/core/config";
import type { Database } from "@/src/core/database";
import { business } from "@/src/composition/db/schema";

function normalize(patch: Partial<CapabilitySettings>, current: CapabilitySettings) {
  const next = { ...current, ...patch };
  if (
    typeof next.bookingEnabled !== "boolean" ||
    typeof next.cancellationEnabled !== "boolean" ||
    typeof next.rescheduleEnabled !== "boolean" ||
    typeof next.guestBookingEnabled !== "boolean" ||
    !Number.isInteger(next.guestRetentionDays) ||
    next.guestRetentionDays < 1 ||
    !Number.isInteger(next.changeCutoffMinutes) ||
    next.changeCutoffMinutes < 0 ||
    (next.workerMode !== "single" && next.workerMode !== "multiple")
  ) {
    throw new RangeError("Invalid capability settings.");
  }
  return next;
}

export class MemoryBusinessConfig implements BusinessConfig {
  private current = { ...defaultSettings };

  constructor(private readonly zone = "Asia/Jerusalem") {}

  async timeZone() {
    return this.zone;
  }

  async settings() {
    return { ...this.current };
  }

  async updateSettings(patch: Partial<CapabilitySettings>) {
    this.current = normalize(patch, this.current);
    return { ...this.current };
  }
}

export class PostgresBusinessConfig implements BusinessConfig {
  constructor(private readonly database: Database) {}

  async timeZone() {
    const row = await this.row();
    return row.timeZone;
  }

  async settings() {
    const row = await this.row();
    return {
      bookingEnabled: row.bookingEnabled,
      cancellationEnabled: row.cancellationEnabled,
      rescheduleEnabled: row.rescheduleEnabled,
      changeCutoffMinutes: row.changeCutoffMinutes,
      workerMode: row.workerMode === "single" ? "single" : "multiple",
      guestBookingEnabled: row.guestBookingEnabled,
      guestRetentionDays: row.guestRetentionDays,
    } as CapabilitySettings;
  }

  async updateSettings(patch: Partial<CapabilitySettings>) {
    const next = normalize(patch, await this.settings());
    await this.database.db
      .update(business)
      .set(next)
      .where(eq(business.id, "default"));
    return next;
  }

  private async row() {
    const [row] = await this.database.db
      .select()
      .from(business)
      .where(eq(business.id, "default"));
    if (!row) throw new Error("Business time zone is not configured.");
    return row;
  }
}
