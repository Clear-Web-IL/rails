export type Service = Readonly<{
  id: string;
  name: string;
  durationMinutes: number;
}>;

export function serviceDuration(durationMinutes: number): number {
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) {
    throw new RangeError("Invalid duration");
  }
  return durationMinutes;
}

export function namedService(
  id: string,
  name: string,
  durationMinutes: number,
): Service {
  if (!id || !name) throw new RangeError("Invalid service");
  return { id, name, durationMinutes: serviceDuration(durationMinutes) };
}
