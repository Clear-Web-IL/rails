import { z } from "zod";

import { InputParseError } from "@/src/entities/errors/common";

const maxDateTimestamp = 8.64e15;
export const appointmentTimestampSchema = z
  .number()
  .min(-maxDateTimestamp)
  .max(maxDateTimestamp);

export const appointmentStatusSchema = z.enum(["booked", "cancelled"]);

export type AppointmentStatus = z.infer<typeof appointmentStatusSchema>;

export const intervalSchema = z
  .object({
    start: appointmentTimestampSchema,
    end: appointmentTimestampSchema,
  })
  .refine((interval) => interval.start < interval.end, {
    message: "Start must be before end",
  });

export type Interval = z.infer<typeof intervalSchema>;

export const appointmentSchema = intervalSchema.and(
  z.object({
    id: z.string().min(1),
    workerId: z.string().min(1),
    serviceId: z.string().min(1),
    ownerId: z.string().min(1).nullable(),
    status: appointmentStatusSchema,
    createdAt: appointmentTimestampSchema,
  }),
);

export type Appointment = z.infer<typeof appointmentSchema>;

export const createAppointmentSchema = z.object({
  start: appointmentTimestampSchema,
  workerId: z.string().min(1).optional(),
  serviceId: z.string().min(1),
});

export type CreateAppointment = z.infer<typeof createAppointmentSchema>;

export const rescheduleAppointmentSchema = z.object({
  start: appointmentTimestampSchema,
});

export type RescheduleAppointment = z.infer<typeof rescheduleAppointmentSchema>;

export function appointmentInterval(
  start: number,
  durationMinutes: number,
): Interval {
  const parsed = intervalSchema.safeParse({
    start,
    end: start + durationMinutes * 60_000,
  });
  if (!parsed.success) {
    throw new InputParseError("Invalid appointment interval", { cause: parsed.error });
  }
  return parsed.data;
}

export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}
