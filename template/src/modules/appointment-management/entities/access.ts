import type { Principal } from "@/src/modules/authentication/public";
import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";

export function bookingOwner(principal: Principal): string | null {
  return principal.role === "customer" ? principal.id : null;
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
): boolean {
  if (principal.role === "administrator") return true;
  if (principal.role === "customer") {
    return appointment.ownerId === principal.id;
  }
  return principal.workerIds.includes(appointment.workerId);
}

export function hidesAppointment(
  principal: Principal,
  appointment: Appointment,
): boolean {
  return principal.role === "customer" && appointment.ownerId !== principal.id;
}

export function appointmentAccess(
  principal: Principal,
  appointment: Appointment,
): "allow" | "hide" | "deny" {
  if (canAccessAppointment(principal, appointment)) return "allow";
  if (hidesAppointment(principal, appointment)) return "hide";
  return "deny";
}
