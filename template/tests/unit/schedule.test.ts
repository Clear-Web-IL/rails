import { expect, it } from "vitest";
import { appointmentInterval, overlaps } from "@/src/modules/appointment-management/entities/appointment";
import {
  assertLocalDate,
  availableSlots,
  fitsWorkingHours,
  startsInFuture,
  localDayBounds,
  localMinuteToUtc,
  zonedClock,
} from "@/src/modules/appointment-management/entities/calendar";
import { namedService, serviceDuration } from "@/src/modules/service-management/entities/service";
import {
  assertHours,
  namedWorker,
  weeklyHours,
} from "@/src/modules/worker-management/entities/hours";

const zone = "Asia/Jerusalem";
const tuesday = "2027-01-05";
const noaHours = [
  { weekday: 2 as const, startMinute: 9 * 60, endMinute: 17 * 60 },
];
const omarHours = [
  { weekday: 2 as const, startMinute: 11 * 60, endMinute: 19 * 60 },
];

it("rejects non-positive service durations and invalid weekly hours", () => {
  expect(() => serviceDuration(0)).toThrow(RangeError);
  expect(() => serviceDuration(30.5)).toThrow(RangeError);
  expect(namedService("cut", "Cut", 30).durationMinutes).toBe(30);
  expect(() =>
    assertHours({ weekday: 2, startMinute: 17 * 60, endMinute: 9 * 60 }),
  ).toThrow(RangeError);
  expect(() =>
    namedWorker("noa", "Noa", [
      { weekday: 2, startMinute: 9 * 60, endMinute: 9 * 60 },
    ]),
  ).toThrow(RangeError);
});

it("converts business-local time to UTC and keeps adjacent intervals open", () => {
  const noonLocal = localMinuteToUtc(tuesday, 12 * 60, zone);
  expect(new Date(noonLocal).toISOString()).toBe("2027-01-05T10:00:00.000Z");
  expect(zonedClock(noonLocal, zone)).toMatchObject({
    date: tuesday,
    weekday: 2,
    minute: 12 * 60,
  });
  const first = appointmentInterval(noonLocal, 30);
  const next = appointmentInterval(first.end, 30);
  expect(overlaps(first, next)).toBe(false);
});

it("lets two workers keep different hours and rejects out-of-hours intervals", () => {
  const tenUtc = Date.parse("2027-01-05T10:00:00Z");
  const thirty = appointmentInterval(tenUtc, 30);
  const early = appointmentInterval(Date.parse("2027-01-05T06:00:00Z"), 30);
  expect(fitsWorkingHours(thirty, noaHours, zone)).toBe(true);
  expect(fitsWorkingHours(thirty, omarHours, zone)).toBe(true);
  expect(fitsWorkingHours(early, noaHours, zone)).toBe(false);
  const nineLocal = appointmentInterval(
    localMinuteToUtc(tuesday, 9 * 60, zone),
    30,
  );
  expect(fitsWorkingHours(nineLocal, noaHours, zone)).toBe(true);
  expect(fitsWorkingHours(nineLocal, omarHours, zone)).toBe(false);
});

it("returns only slots that fit duration, hours and existing bookings", () => {
  const booked = [
    appointmentInterval(Date.parse("2027-01-05T10:00:00Z"), 30),
  ];
  const slots = availableSlots({
    date: tuesday,
    durationMinutes: 30,
    hours: noaHours,
    timeZone: zone,
    booked,
  });
  const starts = slots.map((slot) => new Date(slot.start).toISOString());
  expect(starts).toContain("2027-01-05T07:00:00.000Z");
  expect(starts).not.toContain("2027-01-05T10:00:00.000Z");
  expect(starts).toContain("2027-01-05T10:30:00.000Z");
  expect(starts.at(-1)).toBe("2027-01-05T14:30:00.000Z");
  const longer = availableSlots({
    date: tuesday,
    durationMinutes: 45,
    hours: noaHours,
    timeZone: zone,
    booked: [],
  });
  expect(longer.at(-1)?.end).toBe(Date.parse("2027-01-05T15:00:00.000Z"));
});

it("rejects duplicate weekdays and builds inclusive local day bounds", () => {
  expect(() =>
    weeklyHours([
      { weekday: 2, startMinute: 9 * 60, endMinute: 12 * 60 },
      { weekday: 2, startMinute: 13 * 60, endMinute: 17 * 60 },
    ]),
  ).toThrow(RangeError);
  const bounds = localDayBounds("2027-01-05", "2027-01-05", zone);
  expect(new Date(bounds.start).toISOString()).toBe("2027-01-04T22:00:00.000Z");
  expect(new Date(bounds.end).toISOString()).toBe("2027-01-05T22:00:00.000Z");
  expect(() => localDayBounds("2027-01-06", "2027-01-05", zone)).toThrow(
    RangeError,
  );
});

it("keeps a start that is exactly now and drops earlier starts", () => {
  const noon = localMinuteToUtc(tuesday, 12 * 60, zone);
  expect(startsInFuture(noon, noon)).toBe(true);
  expect(startsInFuture(noon - 1, noon)).toBe(false);
  const slots = availableSlots({
    date: tuesday,
    durationMinutes: 30,
    hours: noaHours,
    timeZone: zone,
    booked: [],
    now: noon,
  });
  const starts = slots.map((slot) => slot.start);
  expect(starts).not.toContain(localMinuteToUtc(tuesday, 9 * 60, zone));
  expect(starts).toContain(noon);
  expect(
    availableSlots({
      date: "2027-01-04",
      durationMinutes: 30,
      hours: [{ weekday: 1, startMinute: 9 * 60, endMinute: 17 * 60 }],
      timeZone: zone,
      booked: [],
      now: noon,
    }),
  ).toEqual([]);
});

it("keeps local slot times across midnight and daylight-saving transitions", () => {
  const spring = "2026-03-27";
  const beforeGap = localMinuteToUtc(spring, 1 * 60 + 30, zone);
  const afterGap = localMinuteToUtc(spring, 3 * 60 + 30, zone);
  expect(zonedClock(beforeGap, zone)).toMatchObject({
    date: spring,
    hour: 1,
    clockMinute: 30,
  });
  expect(zonedClock(afterGap, zone)).toMatchObject({
    date: spring,
    hour: 3,
    clockMinute: 30,
  });
  expect(afterGap - beforeGap).toBe(60 * 60_000);

  const autumn = "2026-10-25";
  const firstOne = localMinuteToUtc(autumn, 1 * 60, zone);
  expect(zonedClock(firstOne, zone).hour).toBe(1);

  const midnight = localMinuteToUtc("2027-01-06", 0, zone);
  expect(zonedClock(midnight, zone)).toMatchObject({
    date: "2027-01-06",
    hour: 0,
    minute: 0,
  });
  const previousEvening = availableSlots({
    date: tuesday,
    durationMinutes: 30,
    hours: noaHours,
    timeZone: zone,
    booked: [],
    now: midnight,
  });
  expect(previousEvening).toEqual([]);
});

it("rejects impossible local dates", () => {
  expect(() => assertLocalDate("2027-02-30")).toThrow(RangeError);
  expect(() =>
    availableSlots({
      date: "2027-02-30",
      durationMinutes: 30,
      hours: noaHours,
      timeZone: zone,
      booked: [],
    }),
  ).toThrow(RangeError);
});
