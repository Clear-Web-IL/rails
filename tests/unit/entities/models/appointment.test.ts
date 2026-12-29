import { expect, it } from "vitest";
import {
  appointmentInterval,
  appointmentSchema,
  createAppointmentSchema,
  overlaps,
  rescheduleAppointmentSchema,
} from "@/src/entities/models/appointment";

const start = Date.parse("2027-01-05T10:00:00.000Z");

it("builds a half-open interval from a start and duration", () => {
  expect(appointmentInterval(start, 30)).toEqual({
    start,
    end: start + 30 * 60_000,
  });
});

it("treats adjacent appointments as non-overlapping", () => {
  const first = appointmentInterval(start, 30);
  const adjacent = appointmentInterval(start + 30 * 60_000, 30);
  const overlapping = appointmentInterval(start + 15 * 60_000, 30);

  expect(overlaps(first, adjacent)).toBe(false);
  expect(overlaps(first, overlapping)).toBe(true);
});

it("accepts a booked appointment", () => {
  const appointment = {
    id: "a1",
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
    status: "booked" as const,
    createdAt: start,
    ...appointmentInterval(start, 30),
  };

  expect(appointmentSchema.parse(appointment)).toEqual(appointment);
});

it("allows booking input without a worker and rejects an empty worker ID", () => {
  const input = { start, serviceId: "cut" };
  expect(createAppointmentSchema.parse(input)).toEqual(input);
  expect(
    createAppointmentSchema.safeParse({ ...input, workerId: "" }).success,
  ).toBe(false);
});

it.each([-8.64e15, 8.64e15])("accepts a representable start of %s", (start) => {
  expect(createAppointmentSchema.parse({ start, serviceId: "cut" }).start).toBe(start);
  expect(rescheduleAppointmentSchema.parse({ start }).start).toBe(start);
});

it.each([8.64e15 + 1, -8.64e15 - 1, Infinity, NaN])(
  "rejects %s as a booking or reschedule timestamp",
  (start) => {
    expect(
      createAppointmentSchema.safeParse({ start, serviceId: "cut" }).success,
    ).toBe(false);
    expect(rescheduleAppointmentSchema.safeParse({ start }).success).toBe(false);
  },
);
