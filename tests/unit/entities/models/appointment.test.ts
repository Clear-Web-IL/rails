import { expect, it } from "vitest";
import {
  appointmentInterval,
  appointmentSchema,
  overlaps,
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
