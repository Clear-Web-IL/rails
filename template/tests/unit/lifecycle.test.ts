import { expect, it } from "vitest";
import { defaultSettings } from "@/src/core/config";
import {
  canChange,
  changeCutoffMs,
} from "@/src/modules/appointment-management/entities/lifecycle";
import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";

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

it("defaults the change cutoff to zero minutes", () => {
  expect(defaultSettings.changeCutoffMinutes).toBe(0);
  expect(changeCutoffMs).toBe(0);
});

it("allows a change at the start when the cutoff is zero", () => {
  expect(canChange(booked, start)).toBe(true);
  expect(canChange(booked, start - 1)).toBe(true);
});

it("rejects a change after the start and after cancellation", () => {
  expect(canChange(booked, start + 1)).toBe(false);
  expect(canChange({ ...booked, status: "cancelled" }, start)).toBe(false);
});

it("still honors a configured two-hour cutoff", () => {
  const twoHours = 2 * 60 * 60 * 1000;
  expect(canChange(booked, start - twoHours, twoHours)).toBe(true);
  expect(canChange(booked, start - twoHours + 1, twoHours)).toBe(false);
});
