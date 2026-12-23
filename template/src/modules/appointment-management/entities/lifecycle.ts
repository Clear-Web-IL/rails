import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";

export const changeCutoffMs = 0;

export function canChange(
  appointment: Appointment,
  now: number,
  cutoffMs = changeCutoffMs,
): boolean {
  if (!Number.isFinite(now)) return false;
  return appointment.status === "booked" && now <= appointment.start - cutoffMs;
}
