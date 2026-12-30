import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import {
  defaultSettings,
  settingsSchema,
  updateSettingsSchema,
  type Settings,
  type UpdateSettings,
} from "@/src/entities/models/settings";

export class SettingsRepositoryMock implements ISettingsRepository {
  private settings: Settings;

  constructor(settings: Settings = defaultSettings) {
    this.settings = settingsSchema.parse(settings);
  }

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
