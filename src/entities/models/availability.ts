import { BookingRuleError, NotFoundError } from "@/src/entities/errors/common";
import {
  appointmentInterval,
  overlaps,
  type Appointment,
  type Interval,
} from "@/src/entities/models/appointment";
import type { Settings } from "@/src/entities/models/settings";
import {
  calendarDateInTimeZone,
  weekdayForZonedDate,
  zonedTimeWindows,
} from "@/src/entities/models/zoned-time";
import type { Hours, Worker } from "@/src/entities/models/worker";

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

  const weekday = weekdayForZonedDate(input.date);
  const hours = input.worker.hours.find((entry) => entry.weekday === weekday);
  if (!hours) {
    return [];
  }

  const windows = zonedTimeWindows(
    input.date,
    hours.startMinute,
    hours.endMinute,
    input.timeZone,
  );
  const durationMs = input.durationMinutes * 60_000;
  const slots: Interval[] = [];
  for (const window of windows) {
    // Keep service durations and slot spacing in elapsed time.
    for (
      let start = window.start;
      start + durationMs <= window.end;
      start += durationMs
    ) {
      const slot = appointmentInterval(start, input.durationMinutes);
      if (
        slot.start >= input.now &&
        !input.booked.some((booked) => overlaps(slot, booked))
      ) {
        slots.push(slot);
      }
    }
  }
  return slots;
}

export function isOpenSlot(slots: Interval[], start: number): boolean {
  return slots.some((slot) => slot.start === start);
}

export function resolveBookingWorker(
  workers: Worker[],
  settings: Settings,
  workerId: string | undefined,
  serviceId: string,
): Worker {
  if (settings.workerMode === "single") {
    if (workers.length !== 1) {
      throw new BookingRuleError("Single worker mode needs one worker");
    }
    const only = workers[0];
    if (!only || (workerId && workerId !== only.id)) {
      throw new BookingRuleError("This business has one worker");
    }
    if (!only.serviceIds.includes(serviceId)) {
      throw new BookingRuleError("Worker does not offer this service");
    }
    return only;
  }

  if (!workerId) {
    throw new BookingRuleError("Worker is required");
  }
  const worker = workers.find((entry) => entry.id === workerId);
  if (!worker) {
    throw new NotFoundError("Worker not found");
  }
  if (!worker.serviceIds.includes(serviceId)) {
    throw new BookingRuleError("Worker does not offer this service");
  }
  return worker;
}

export function appointmentFitsHours(
  appointment: Appointment,
  hours: Hours[],
  timeZone: string,
): boolean {
  const date = calendarDateInTimeZone(appointment.start, timeZone);
  const weekday = weekdayForZonedDate(date);
  const day = hours.find((entry) => entry.weekday === weekday);
  if (!day) {
    return false;
  }
  return zonedTimeWindows(date, day.startMinute, day.endMinute, timeZone).some(
    (window) =>
      appointment.start >= window.start && appointment.end <= window.end,
  );
}
