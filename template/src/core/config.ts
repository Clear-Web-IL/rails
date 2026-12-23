export type WorkerMode = "single" | "multiple";

export type CapabilitySettings = {
  bookingEnabled: boolean;
  cancellationEnabled: boolean;
  rescheduleEnabled: boolean;
  changeCutoffMinutes: number;
  workerMode: WorkerMode;
};

export const defaultSettings: CapabilitySettings = {
  bookingEnabled: true,
  cancellationEnabled: true,
  rescheduleEnabled: true,
  changeCutoffMinutes: 120,
  workerMode: "multiple",
};

export interface BusinessConfig {
  timeZone(): Promise<string>;
  settings(): Promise<CapabilitySettings>;
  updateSettings(
    patch: Partial<CapabilitySettings>,
  ): Promise<CapabilitySettings>;
}
