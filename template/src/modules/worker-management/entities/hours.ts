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
