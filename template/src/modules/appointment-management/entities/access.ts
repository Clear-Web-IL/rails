import type { Principal } from "@/src/modules/authentication/public";
import { isGuest } from "@/src/modules/authentication/public";
import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";

export function bookingOwner(principal: Principal): string | null {
  return principal.role === "customer" ? principal.id : null;
}

export function isUpcomingGuestAppointment(
  appointment: Appointment,
  now: number,
): boolean {
  return appointment.status === "booked" && appointment.start > now;
}

export function canBook(principal: Principal, workerId: string): boolean {
  if (principal.role === "customer" || principal.role === "administrator") {
    return true;
  }
  return principal.workerIds.includes(workerId);
}

export function canViewSchedule(principal: Principal, workerId: string): boolean {
  if (principal.role === "administrator") return true;
  return principal.role === "worker" && principal.workerIds.includes(workerId);
}

export function canAccessAppointment(
  principal: Principal,
  appointment: Appointment,
  now = 0,
): boolean {
  if (principal.role === "administrator") return true;
  if (principal.role === "customer") {
    if (appointment.ownerId !== principal.id) return false;
    if (isGuest(principal)) return isUpcomingGuestAppointment(appointment, now);
    return true;
  }
  return principal.workerIds.includes(appointment.workerId);
}

export function hidesAppointment(
  principal: Principal,
  appointment: Appointment,
  now = 0,
): boolean {
  if (principal.role !== "customer") return false;
  if (appointment.ownerId !== principal.id) return true;
  return isGuest(principal) && !isUpcomingGuestAppointment(appointment, now);
}

export function appointmentAccess(
  principal: Principal,
  appointment: Appointment,
  now = 0,
): "allow" | "hide" | "deny" {
  if (canAccessAppointment(principal, appointment, now)) return "allow";
  if (hidesAppointment(principal, appointment, now)) return "hide";
  return "deny";
}
