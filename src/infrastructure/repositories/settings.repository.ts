import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import {
  defaultSettings,
  settingsSchema,
  updateSettingsSchema,
  type Settings,
  type UpdateSettings,
} from "@/src/entities/models/settings";

export class SettingsRepository implements ISettingsRepository {
  private settings = settingsSchema.parse(defaultSettings);

  async get(): Promise<Settings> {
    return settingsSchema.parse(this.settings);
  }

  async update(update: UpdateSettings): Promise<Settings> {
    this.settings = settingsSchema.parse({
      ...this.settings,
      ...updateSettingsSchema.parse(update),
    });
    return settingsSchema.parse(this.settings);
  }
}
