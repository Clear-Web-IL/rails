import {
  appointmentInterval,
  overlaps,
  type Interval,
} from "./appointment";

export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Hours = Readonly<{
  weekday: Weekday;
  startMinute: number;
  endMinute: number;
}>;

export type Worker = Readonly<{
  id: string;
  name: string;
  hours: readonly Hours[];
}>;

const weekdays: Record<string, Weekday> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export function assertHours(hours: Hours): Hours {
  if (!weekdaysValue(hours.weekday)) throw new RangeError("Invalid weekday");
  if (
    !Number.isInteger(hours.startMinute) ||
    !Number.isInteger(hours.endMinute) ||
    hours.startMinute < 0 ||
    hours.endMinute > 24 * 60 ||
    hours.startMinute >= hours.endMinute
  ) {
    throw new RangeError("Invalid hours");
  }
  return hours;
}

export function weeklyHours(hours: readonly Hours[]): Hours[] {
  const seen = new Set<number>();
  return hours.map((entry) => {
    const valid = assertHours(entry);
    if (seen.has(valid.weekday)) throw new RangeError("Invalid hours");
    seen.add(valid.weekday);
    return valid;
  });
}

export function namedWorker(
  id: string,
  name: string,
  hours: readonly Hours[],
): Worker {
  if (!id || !name) throw new RangeError("Invalid worker");
  return { id, name, hours: weeklyHours(hours) };
}

function weekdaysValue(value: number): value is Weekday {
  return value >= 1 && value <= 7;
}

type ZonedClock = {
  date: string;
  weekday: Weekday;
  minute: number;
  clockMinute: number;
  year: number;
  month: number;
  day: number;
  hour: number;
};

export function zonedClock(epoch: number, timeZone: string): ZonedClock {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(epoch))
      .map((part) => [part.type, part.value]),
  );
  const weekday = weekdays[parts.weekday ?? ""];
  if (!weekday) throw new RangeError("Invalid time zone");
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour);
  const minute = Number(parts.minute);
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday,
    minute: hour * 60 + minute,
    clockMinute: minute,
    year,
    month,
    day,
    hour,
  };
}

export function assertLocalDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new RangeError("Invalid date");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    throw new RangeError("Invalid date");
  }
  return date;
}

export function nextLocalDate(date: string): string {
  assertLocalDate(date);
  const utc = new Date(date + "T00:00:00.000Z");
  utc.setUTCDate(utc.getUTCDate() + 1);
  return utc.toISOString().slice(0, 10);
}

export function localDayBounds(
  from: string,
  to: string,
  timeZone: string,
): Interval {
  assertLocalDate(from);
  assertLocalDate(to);
  if (from > to) throw new RangeError("Invalid date range");
  return {
    start: localMinuteToUtc(from, 0, timeZone),
    end: localMinuteToUtc(nextLocalDate(to), 0, timeZone),
  };
}

export function localMinuteToUtc(
  date: string,
  minuteOfDay: number,
  timeZone: string,
): number {
  assertLocalDate(date);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new RangeError("Invalid date");
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  let guess = Date.UTC(year, month - 1, day, hour, minute);
  for (let attempt = 0; attempt < 4; attempt++) {
    const zoned = zonedClock(guess, timeZone);
    const wanted = Date.UTC(year, month - 1, day, hour, minute);
    const got = Date.UTC(
      zoned.year,
      zoned.month - 1,
      zoned.day,
      zoned.hour,
      zoned.clockMinute,
    );
    guess += wanted - got;
  }
  return guess;
}

export function fitsWorkingHours(
  interval: Interval,
  hours: readonly Hours[],
  timeZone: string,
): boolean {
  const start = zonedClock(interval.start, timeZone);
  const endInstant = interval.end - 1;
  const end = zonedClock(interval.end, timeZone);
  const last = zonedClock(endInstant, timeZone);
  if (start.date !== last.date) return false;
  const window = hours.find((entry) => entry.weekday === start.weekday);
  if (!window) return false;
  const endMinute =
    end.date === start.date ? end.minute : last.minute + 1;
  return start.minute >= window.startMinute && endMinute <= window.endMinute;
}

export function availableSlots(input: {
  date: string;
  durationMinutes: number;
  hours: readonly Hours[];
  timeZone: string;
  booked: readonly Interval[];
  stepMinutes?: number;
}): Interval[] {
  assertLocalDate(input.date);
  const step = input.stepMinutes ?? 15;
  if (!Number.isInteger(step) || step <= 0) throw new RangeError("Invalid step");
  const slots: Interval[] = [];
  for (let minute = 0; minute < 24 * 60; minute += step) {
    const start = localMinuteToUtc(input.date, minute, input.timeZone);
    const interval = appointmentInterval(start, input.durationMinutes);
    if (!fitsWorkingHours(interval, input.hours, input.timeZone)) continue;
    if (input.booked.some((booking) => overlaps(booking, interval))) continue;
    slots.push(interval);
  }
  return slots;
}
