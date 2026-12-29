import { BookingRuleError } from "@/src/entities/errors/common";
import {
  appointmentInterval,
  overlaps,
  type Interval,
} from "@/src/entities/models/appointment";
import {
  epochFromZonedDateAndMinute,
  weekdayForZonedDate,
} from "@/src/entities/models/zoned-time";
import type { Worker } from "@/src/entities/models/worker";

const calendarDate = /^\d{4}-\d{2}-\d{2}$/;

export function isCalendarDate(date: string): boolean {
  if (!calendarDate.test(date)) {
    return false;
  }
  const [year, month, day] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export function openSlots(input: {
  date: string;
  timeZone: string;
  worker: Worker;
  durationMinutes: number;
  now: number;
  booked: Interval[];
}): Interval[] {
  if (!isCalendarDate(input.date)) {
    throw new BookingRuleError("Date must be YYYY-MM-DD");
  }

  const weekday = weekdayForZonedDate(input.date, input.timeZone);
  const hours = input.worker.hours.find((entry) => entry.weekday === weekday);
  if (!hours) {
    return [];
  }

  const slots: Interval[] = [];
  for (
    let minute = hours.startMinute;
    minute + input.durationMinutes <= hours.endMinute;
    minute += input.durationMinutes
  ) {
    const start = epochFromZonedDateAndMinute(
      input.date,
      minute,
      input.timeZone,
    );
    const slot = appointmentInterval(start, input.durationMinutes);
    if (slot.start < input.now) {
      continue;
    }
    if (input.booked.some((booked) => overlaps(slot, booked))) {
      continue;
    }
    slots.push(slot);
  }
  return slots;
}

export function isOpenSlot(slots: Interval[], start: number): boolean {
  return slots.some((slot) => slot.start === start);
}
