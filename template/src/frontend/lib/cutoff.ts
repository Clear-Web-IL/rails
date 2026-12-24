export function changeStillOpen(
  start: string,
  cutoffMinutes: number,
  now: number,
) {
  const startMs = Date.parse(start);
  return (
    Number.isFinite(startMs) &&
    Number.isFinite(now) &&
    now <= startMs - cutoffMinutes * 60_000
  );
}
