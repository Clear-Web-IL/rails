import type { Settings, UpdateSettings } from "@/src/entities/models/settings";

export interface ISettingsRepository {
  get(): Promise<Settings>;
  update(update: UpdateSettings): Promise<Settings>;
}
