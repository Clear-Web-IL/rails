import { z } from "zod";

export const appointmentStatusSchema = z.enum(["booked", "cancelled"]);

export type AppointmentStatus = z.infer<typeof appointmentStatusSchema>;

export const intervalSchema = z
  .object({
    start: z.number().finite(),
    end: z.number().finite(),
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
    createdAt: z.number().finite(),
  }),
);

export type Appointment = z.infer<typeof appointmentSchema>;

export const createAppointmentSchema = z.object({
  start: z.number().finite(),
  workerId: z.string().min(1),
  serviceId: z.string().min(1),
});

export type CreateAppointment = z.infer<typeof createAppointmentSchema>;

export const rescheduleAppointmentSchema = z.object({
  start: z.number().finite(),
});

export type RescheduleAppointment = z.infer<typeof rescheduleAppointmentSchema>;

export function appointmentInterval(
  start: number,
  durationMinutes: number,
): Interval {
  return intervalSchema.parse({
    start,
    end: start + durationMinutes * 60_000,
  });
}

export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}
