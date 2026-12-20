export type Interval = Readonly<{ start: number; end: number }>;
export type Appointment = Interval & {
  readonly id: string;
  readonly workerId: string;
  readonly serviceId: string;
};

export function appointmentInterval(
  start: number,
  durationMinutes: number,
): Interval {
  if (!Number.isFinite(start)) throw new RangeError("Invalid start");
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    throw new RangeError("Invalid duration");
  }
  return { start, end: start + durationMinutes * 60_000 };
}

export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}
