import { expect, it } from "vitest";
import {
  canChange,
  changeCutoffMs,
} from "../../src/modules/appointment-management/entities/lifecycle";
import type { Appointment } from "../../src/modules/appointment-management/entities/appointment";

const start = Date.parse("2027-01-05T10:00:00Z");
const booked: Appointment = {
  id: "a1",
  workerId: "noa",
  serviceId: "cut",
  ownerId: "dana",
  start,
  end: start + 30 * 60_000,
  status: "booked",
};

it("allows a change at exactly two hours before the start", () => {
  expect(canChange(booked, start - changeCutoffMs)).toBe(true);
  expect(canChange(booked, start - changeCutoffMs - 1)).toBe(true);
});

it("rejects a change inside the two-hour cutoff and after cancellation", () => {
  expect(canChange(booked, start - changeCutoffMs + 1)).toBe(false);
  expect(canChange(booked, start)).toBe(false);
  expect(canChange({ ...booked, status: "cancelled" }, start - changeCutoffMs)).toBe(
    false,
  );
});
