import { z } from "zod";

export const workerModeSchema = z.enum(["single", "multiple"]);

export type WorkerMode = z.infer<typeof workerModeSchema>;

export const settingsSchema = z.object({
  timeZone: z.string().min(1),
  bookingEnabled: z.boolean(),
  cancellationEnabled: z.boolean(),
  rescheduleEnabled: z.boolean(),
  changeCutoffMinutes: z.number().int().nonnegative(),
  workerMode: workerModeSchema,
  guestBookingEnabled: z.boolean(),
  guestRetentionDays: z.number().int().positive(),
});

export type Settings = z.infer<typeof settingsSchema>;

export const updateSettingsSchema = settingsSchema
  .omit({ timeZone: true })
  .partial()
  .refine((update) => Object.keys(update).length > 0);

export type UpdateSettings = z.infer<typeof updateSettingsSchema>;

export const defaultSettings: Settings = {
  timeZone: "Asia/Jerusalem",
  bookingEnabled: true,
  cancellationEnabled: true,
  rescheduleEnabled: true,
  changeCutoffMinutes: 0,
  workerMode: "multiple",
  guestBookingEnabled: true,
  guestRetentionDays: 30,
};
