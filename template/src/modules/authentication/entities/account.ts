import { InvalidAccount } from "@/src/core/errors";
import type { Role } from "@/src/modules/authentication/entities/principal";

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
export const RECOVERY_TTL_MS = 60 * 60 * 1000;
export const RECOVERY_MESSAGE =
  "If that email is registered, recovery instructions were created.";

export function normalizeEmail(email: string): string {
  const value = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 120) {
    throw new InvalidAccount();
  }
  return value;
}

export function assertPassword(password: string): string {
  if (password.length < 8 || password.length > 128) throw new InvalidAccount();
  return password;
}

export function assertRole(role: string): Role {
  if (role === "customer" || role === "worker" || role === "administrator") {
    return role;
  }
  throw new InvalidAccount();
}
