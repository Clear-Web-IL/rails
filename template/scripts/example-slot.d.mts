export const TIME_ZONE: string;

export function todayInZone(timeZone?: string, now?: number): string;
export function addDays(date: string, days: number): string;
export function weekdayInZone(date: string, timeZone?: string): number;
export function localMinuteToUtc(
  date: string,
  minuteOfDay: number,
  timeZone?: string,
): number;
export function nextOpenDate(options?: {
  timeZone?: string;
  weekday?: number;
  minDaysAhead?: number;
  week?: number;
  now?: number;
}): string;
export function closedDateAfter(openDate: string): string;
export function futureSlot(options?: {
  timeZone?: string;
  weekday?: number;
  minDaysAhead?: number;
  week?: number;
  now?: number;
  date?: string;
  localHour?: number;
  localMinute?: number;
  durationMinutes?: number;
}): {
  timeZone: string;
  date: string;
  closedDate: string;
  start: string;
  end: string;
  moved: string;
  localStart: string;
  localEnd: string;
  localMoved: string;
};
