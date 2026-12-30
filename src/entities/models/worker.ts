import { z } from "zod";

export const weekdaySchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
  z.literal(7),
]);

export type Weekday = z.infer<typeof weekdaySchema>;

export const hoursSchema = z
  .object({
    weekday: weekdaySchema,
    startMinute: z.number().int().min(0).max(24 * 60),
    endMinute: z.number().int().min(0).max(24 * 60),
  })
  .refine((hours) => hours.startMinute < hours.endMinute, {
    message: "Start must be before end",
  });

export type Hours = z.infer<typeof hoursSchema>;

export const workerNamesSchema = z.object({
  en: z.string().min(1),
  he: z.string(),
});

export type WorkerNames = z.infer<typeof workerNamesSchema>;

export const workerSchema = z.object({
  id: z.string().min(1),
  accountId: z.string().min(1),
  serviceIds: z.array(z.string().min(1)),
  names: workerNamesSchema,
  hours: z.array(hoursSchema).superRefine((hours, context) => {
    const seen = new Set<number>();
    for (const entry of hours) {
      if (seen.has(entry.weekday)) {
        context.addIssue({
          code: "custom",
          message: "Each weekday may appear only once",
        });
        return;
      }
      seen.add(entry.weekday);
    }
  }),
  phone: z.string().max(32),
  image: z.string(),
  bio: z.string().max(500),
});

export type Worker = z.infer<typeof workerSchema>;

export const createWorkerSchema = workerSchema.omit({ id: true, hours: true });

export type CreateWorker = z.infer<typeof createWorkerSchema>;

export const updateWorkerSchema = createWorkerSchema.partial().refine(
  (update) => Object.keys(update).length > 0,
);

export type UpdateWorker = z.infer<typeof updateWorkerSchema>;

export const replaceWorkerHoursSchema = z.object({
  hours: workerSchema.shape.hours,
});

export type ReplaceWorkerHours = z.infer<typeof replaceWorkerHoursSchema>;
