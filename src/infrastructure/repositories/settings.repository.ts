import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import {
  defaultSettings,
  settingsSchema,
  updateSettingsSchema,
  type Settings,
  type UpdateSettings,
} from "@/src/entities/models/settings";

export class SettingsRepository implements ISettingsRepository {
  constructor(private readonly rows = new Map<string, Settings>()) {
    this.rows.set("settings", settingsSchema.parse(defaultSettings));
  }

  async get(): Promise<Settings> {
    return settingsSchema.parse(this.rows.get("settings"));
  }

  async update(update: UpdateSettings): Promise<Settings> {
    const settings = settingsSchema.parse({
      ...this.rows.get("settings"),
      ...updateSettingsSchema.parse(update),
    });
    this.rows.set("settings", settings);
    return { ...settings };
  }
}
