import { InputParseError } from "@/src/entities/errors/common";
import type { Interval } from "@/src/entities/models/appointment";
import type { Weekday } from "@/src/entities/models/worker";

const minuteMs = 60_000;
const dayMs = 24 * 60 * minuteMs;

const weekdayByLabel: Record<string, Weekday> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

function zonedFormatter(timeZone: string): Intl.DateTimeFormat {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
}

function zonedParts(epochMs: number, formatter: Intl.DateTimeFormat) {
  const parts = formatter.formatToParts(new Date(epochMs));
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

function offsetMs(epochMs: number, formatter: Intl.DateTimeFormat): number {
  const parts = zonedParts(epochMs, formatter);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - Math.floor(epochMs / 1000) * 1000;
}

export function weekdayInTimeZone(epochMs: number, timeZone: string): Weekday {
  return zonedParts(epochMs, zonedFormatter(timeZone)).weekday;
}

export function minuteOfDayInTimeZone(
  epochMs: number,
  timeZone: string,
): number {
  const parts = zonedParts(epochMs, zonedFormatter(timeZone));
  return parts.hour * 60 + parts.minute;
}

export function epochFromZonedDateAndMinute(
  date: string,
  minuteOfDay: number,
  timeZone: string,
): number {
  const local = localDateAsUtc(date) + minuteOfDay * minuteMs;
  for (const segment of offsetSegments(local, local + minuteMs, timeZone)) {
    const instant = local - segment.offset;
    if (instant >= segment.start && instant < segment.end) {
      return instant; // Earliest occurrence when the local minute repeats.
    }
  }
  throw new InputParseError("Local time does not exist in this time zone");
}

export function weekdayForZonedDate(date: string): Weekday {
  return weekdayInTimeZone(localDateAsUtc(date), "UTC");
}

function localDateAsUtc(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

function* offsetSegments(
  localStart: number,
  localEnd: number,
  timeZone: string,
) {
  const formatter = zonedFormatter(timeZone);
  // UTC offsets are smaller than a day in either direction.
  let start = localStart - dayMs;
  const end = localEnd + dayMs;
  let offset = offsetMs(start, formatter);
  // IANA offset transitions are spaced more than six hours apart.
  let probe = start;
  while (probe < end) {
    const next = Math.min(probe + dayMs / 4, end);
    const nextOffset = offsetMs(next, formatter);
    if (nextOffset !== offset) {
      let before = probe;
      let after = next;
      while (after - before > 1) {
        const mid = Math.floor((before + after) / 2);
        if (offsetMs(mid, formatter) === offset) {
          before = mid;
        } else {
          after = mid;
        }
      }
      yield { start, end: after, offset };
      start = after;
      offset = nextOffset;
    }
    probe = next;
  }
  yield { start, end, offset };
}

// Project a half-open local range onto the elapsed timeline. Skipped times
// contribute nothing, and repeated times contribute both occurrences. Merge
// adjoining pieces only if there is no closed time between them.
export function zonedTimeWindows(
  date: string,
  startMinute: number,
  endMinute: number,
  timeZone: string,
): Interval[] {
  const midnight = localDateAsUtc(date);
  const localStart = midnight + startMinute * minuteMs;
  const localEnd = midnight + endMinute * minuteMs;
  const windows: Interval[] = [];
  for (const segment of offsetSegments(localStart, localEnd, timeZone)) {
    const start = Math.max(segment.start, localStart - segment.offset);
    const end = Math.min(segment.end, localEnd - segment.offset);
    if (start >= end) {
      continue;
    }
    const previous = windows.at(-1);
    if (previous?.end === start) {
      previous.end = end;
    } else {
      windows.push({ start, end });
    }
  }
  return windows;
}
