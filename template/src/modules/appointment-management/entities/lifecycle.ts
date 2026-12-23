import type { Appointment } from "./appointment";

export const changeCutoffMs = 2 * 60 * 60 * 1000;

export function canChange(
  appointment: Appointment,
  now: number,
  cutoffMs = changeCutoffMs,
): boolean {
  if (!Number.isFinite(now)) return false;
  return appointment.status === "booked" && now <= appointment.start - cutoffMs;
}
