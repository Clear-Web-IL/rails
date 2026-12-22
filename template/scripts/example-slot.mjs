#!/usr/bin/env node
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const TIME_ZONE = "Asia/Jerusalem";

const WEEKDAYS = { Sun: 7, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function pad(value) {
  return String(value).padStart(2, "0");
}

function zonedParts(epoch, timeZone) {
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
  return {
    date: parts.year + "-" + parts.month + "-" + parts.day,
    weekday: WEEKDAYS[parts.weekday ?? ""] ?? 0,
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

export function todayInZone(timeZone = TIME_ZONE, now = Date.now()) {
  return zonedParts(now, timeZone).date;
}

export function addDays(date, days) {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

export function weekdayInZone(date, timeZone = TIME_ZONE) {
  return zonedParts(localMinuteToUtc(date, 12 * 60, timeZone), timeZone).weekday;
}

export function localMinuteToUtc(date, minuteOfDay, timeZone = TIME_ZONE) {
  const [year, month, day] = date.split("-").map(Number);
  const hour = Math.floor(minuteOfDay / 60);
  const minute = minuteOfDay % 60;
  let guess = Date.UTC(year, month - 1, day, hour, minute);
  for (let attempt = 0; attempt < 4; attempt++) {
    const zoned = zonedParts(guess, timeZone);
    const wanted = Date.UTC(year, month - 1, day, hour, minute);
    const got = Date.UTC(
      zoned.year,
      zoned.month - 1,
      zoned.day,
      zoned.hour,
      zoned.minute,
    );
    guess += wanted - got;
  }
  return guess;
}

export function nextOpenDate(options = {}) {
  const timeZone = options.timeZone ?? TIME_ZONE;
  const weekday = options.weekday ?? 2;
  const minDaysAhead = options.minDaysAhead ?? 7;
  const week = options.week ?? 0;
  let date = addDays(todayInZone(timeZone, options.now), minDaysAhead);
  while (weekdayInZone(date, timeZone) !== weekday) {
    date = addDays(date, 1);
  }
  return addDays(date, week * 7);
}

export function closedDateAfter(openDate) {
  let date = addDays(openDate, -1);
  while (weekdayInZone(date) !== 1) {
    date = addDays(date, -1);
  }
  return date;
}

export function futureSlot(options = {}) {
  const timeZone = options.timeZone ?? TIME_ZONE;
  const localHour = options.localHour ?? 12;
  const localMinute = options.localMinute ?? 0;
  const durationMinutes = options.durationMinutes ?? 30;
  const date = options.date ?? nextOpenDate(options);
  const startMs = localMinuteToUtc(
    date,
    localHour * 60 + localMinute,
    timeZone,
  );
  const endMs = startMs + durationMinutes * 60_000;
  const movedMs = startMs + 30 * 60_000;
  return {
    timeZone,
    date,
    closedDate: closedDateAfter(date),
    start: new Date(startMs).toISOString(),
    end: new Date(endMs).toISOString(),
    moved: new Date(movedMs).toISOString(),
    localStart:
      pad(localHour) + ":" + pad(localMinute),
    localEnd: new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(endMs)),
    localMoved: new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(movedMs)),
  };
}

function parseArgs(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--shell") options.shell = true;
    else if (arg === "--week") options.week = Number(argv[++index]);
    else if (arg === "--weekday") options.weekday = Number(argv[++index]);
    else if (arg === "--hour") options.localHour = Number(argv[++index]);
    else if (arg === "--duration") options.durationMinutes = Number(argv[++index]);
  }
  return options;
}

function printShell(slot) {
  process.stdout.write(
    [
      "SLOT_DATE=" + slot.date,
      "SLOT_CLOSED=" + slot.closedDate,
      "SLOT_START=" + slot.start,
      "SLOT_END=" + slot.end,
      "SLOT_MOVED=" + slot.moved,
      "SLOT_LOCAL_START=" + slot.localStart,
      "SLOT_LOCAL_END=" + slot.localEnd,
      "",
    ].join("\n"),
  );
}

const invoked =
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (invoked) {
  const options = parseArgs(process.argv.slice(2));
  const slot = futureSlot(options);
  if (options.shell) printShell(slot);
  else console.log(JSON.stringify(slot));
}
