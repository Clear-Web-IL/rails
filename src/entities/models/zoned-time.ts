import { InputParseError } from "@/src/entities/errors/common";
import type { Weekday } from "@/src/entities/models/worker";

const weekdayByLabel: Record<string, Weekday> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

function zonedParts(epochMs: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(epochMs));

  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return {
    weekday: weekdayByLabel[value("weekday")] ?? missingWeekday(),
    year: Number(value("year")),
    month: Number(value("month")),
    day: Number(value("day")),
    hour: Number(value("hour")),
    minute: Number(value("minute")),
    second: Number(value("second")),
  };
}

function missingWeekday(): never {
  throw new InputParseError("Unknown weekday");
}

export function calendarDateInTimeZone(
  epochMs: number,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(epochMs));
}

function offsetMs(epochMs: number, timeZone: string): number {
  const parts = zonedParts(epochMs, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - epochMs;
}

export function weekdayInTimeZone(epochMs: number, timeZone: string): Weekday {
  return zonedParts(epochMs, timeZone).weekday;
}

export function epochFromZonedDateAndMinute(
  date: string,
  minuteOfDay: number,
  timeZone: string,
): number {
  const [year, month, day] = date.split("-").map(Number);
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  const firstGuess = localAsUtc - offsetMs(localAsUtc, timeZone);
  return localAsUtc - offsetMs(firstGuess, timeZone);
}

export function weekdayForZonedDate(date: string, timeZone: string): Weekday {
  return weekdayInTimeZone(
    epochFromZonedDateAndMinute(date, 12 * 60, timeZone),
    timeZone,
  );
}
