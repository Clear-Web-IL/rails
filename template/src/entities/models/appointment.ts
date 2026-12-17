export type Interval = Readonly<{ start: number; end: number }>;
export type Appointment = Interval & { readonly id: string };

export function appointmentInterval(start: number): Interval {
  if (!Number.isFinite(start)) throw new RangeError("Invalid start");
  return { start, end: start + 30 * 60_000 };
}

export function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}
