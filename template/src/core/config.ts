export type WorkerMode = "single" | "multiple";

export type CapabilitySettings = {
  bookingEnabled: boolean;
  cancellationEnabled: boolean;
  rescheduleEnabled: boolean;
  changeCutoffMinutes: number;
  workerMode: WorkerMode;
  guestBookingEnabled: boolean;
  guestRetentionDays: number;
};

export const defaultSettings: CapabilitySettings = {
  bookingEnabled: true,
  cancellationEnabled: true,
  rescheduleEnabled: true,
  changeCutoffMinutes: 0,
  workerMode: "multiple",
  guestBookingEnabled: true,
  guestRetentionDays: 30,
};

export interface BusinessConfig {
  timeZone(): Promise<string>;
  settings(): Promise<CapabilitySettings>;
  updateSettings(
    patch: Partial<CapabilitySettings>,
  ): Promise<CapabilitySettings>;
}
