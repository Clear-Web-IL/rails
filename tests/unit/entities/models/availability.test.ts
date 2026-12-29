import { expect, it } from "vitest";
import {
  appointmentFitsHours,
  openSlots,
} from "@/src/entities/models/availability";
import type { Interval } from "@/src/entities/models/appointment";
import type { Hours, Worker } from "@/src/entities/models/worker";

const timeZone = "America/New_York";

function workerWithHours(hours: Hours): Worker {
  return {
    id: "worker",
    accountId: "account",
    serviceIds: ["service"],
    names: { en: "Worker", he: "" },
    hours: [hours],
    phone: "",
    image: "",
    bio: "",
  };
}

function slotsFor(
  date: string,
  hours: Hours,
  durationMinutes = 30,
  booked: Interval[] = [],
) {
  return openSlots({
    date,
    timeZone,
    worker: workerWithHours(hours),
    durationMinutes,
    now: 0,
    booked,
  });
}

function fits(interval: Interval, hours: Hours): boolean {
  return appointmentFitsHours(
    {
      ...interval,
      id: "appointment",
      workerId: "worker",
      serviceId: "service",
      ownerId: "customer",
      status: "booked",
      createdAt: 0,
    },
    [hours],
    timeZone,
  );
}

it("offers each elapsed slot once across the spring-forward gap", () => {
  const hours = { weekday: 7, startMinute: 60, endMinute: 240 } as const;
  const slots = slotsFor("2027-03-14", hours);
  expect(slots.map(({ start }) => start)).toEqual(
    ["06:00", "06:30", "07:00", "07:30"].map((time) =>
      Date.parse(`2027-03-14T${time}:00Z`),
    ),
  );
  expect(slots.every((slot) => fits(slot, hours))).toBe(true);

  const startsInGap = { ...hours, startMinute: 150 };
  expect(slotsFor("2027-03-14", startsInGap)).toEqual(slots.slice(2));
  expect(slotsFor("2027-03-14", { ...startsInGap, endMinute: 180 })).toEqual([]);
});

it("uses elapsed duration even when it does not divide the spring-forward jump", () => {
  const hours = { weekday: 7, startMinute: 60, endMinute: 240 } as const;
  const slots = slotsFor("2027-03-14", hours, 45);
  expect(slots).toEqual([
    {
      start: Date.parse("2027-03-14T06:00Z"),
      end: Date.parse("2027-03-14T06:45Z"),
    },
    {
      start: Date.parse("2027-03-14T06:45Z"),
      end: Date.parse("2027-03-14T07:30Z"),
    },
  ]);
  expect(slots.every((slot) => fits(slot, hours))).toBe(true);
});

it("offers both occurrences of a repeated hour without treating them as booked together", () => {
  const hours = { weekday: 7, startMinute: 60, endMinute: 120 } as const;
  const slots = slotsFor("2027-11-07", hours);
  expect(slots.map(({ start }) => start)).toEqual(
    ["05:00", "05:30", "06:00", "06:30"].map((time) =>
      Date.parse(`2027-11-07T${time}:00Z`),
    ),
  );
  expect(slots.every((slot) => fits(slot, hours))).toBe(true);
  expect(slotsFor("2027-11-07", hours, 30, [slots[0]])).toEqual(slots.slice(1));
});

it("does not bridge the closed portion of a partially repeated hour", () => {
  const hours = { weekday: 7, startMinute: 75, endMinute: 105 } as const;
  const slots = slotsFor("2027-11-07", hours);
  expect(slots.map(({ start }) => start)).toEqual(
    ["05:15", "06:15"].map((time) => Date.parse(`2027-11-07T${time}:00Z`)),
  );
  expect(slots.every((slot) => fits(slot, hours))).toBe(true);
  expect(fits({ start: slots[0].start, end: slots[1].end }, hours)).toBe(false);
});

it("allows a slot to end at midnight but not after closing", () => {
  const hours = { weekday: 7, startMinute: 23 * 60, endMinute: 24 * 60 } as const;
  const slots = slotsFor("2027-01-03", hours);
  expect(slots).toHaveLength(2);
  expect(slots[1].end).toBe(Date.parse("2027-01-04T05:00Z"));
  expect(fits(slots[1], hours)).toBe(true);
  expect(fits({ ...slots[1], end: slots[1].end + 1 }, hours)).toBe(false);
});
