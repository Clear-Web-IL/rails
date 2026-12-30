import { InvalidAccount } from "@/src/core/errors";
import type { Role } from "@/src/modules/authentication/entities/principal";

export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
export const RECOVERY_TTL_MS = 60 * 60 * 1000;
export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const VERIFICATION_TTL_MS = 15 * 60 * 1000;
export const GUEST_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
export const DEFAULT_GUEST_RETENTION_DAYS = 30;
export const RECOVERY_MESSAGE =
  "If that email is registered, recovery instructions were created.";
export const OTP_MESSAGE =
  "If that identifier can receive a code, a verification code was created.";

export type IdentifierKind = "email" | "phone";
export type OtpPurpose =
  | "guest"
  | "sign-in"
  | "register"
  | "add-identifier"
  | "transfer";

export function normalizeEmail(email: string): string {
  const value = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || value.length > 120) {
    throw new InvalidAccount("invalid_identifier", "email");
  }
  return value;
}

export function assertPassword(password: string): string {
  if (password.length < 8 || password.length > 128)
    throw new InvalidAccount("invalid_password", "password");
  return password;
}

export function normalizePhone(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/[^\d+]/g, "");
  const normalized = digits.startsWith("+")
    ? "+" + digits.slice(1).replace(/\D/g, "")
    : digits.replace(/\D/g, "");
  const national = normalized.startsWith("+")
    ? normalized.slice(1)
    : normalized;
  if (national.length < 8 || national.length > 15)
    throw new InvalidAccount("invalid_identifier", "phone");
  return normalized.startsWith("+") ? normalized : "+" + national;
}

export function normalizeIdentifier(
  kind: IdentifierKind,
  value: string,
): string {
  return kind === "email" ? normalizeEmail(value) : normalizePhone(value);
}

export function identifierKindOf(value: string): IdentifierKind {
  return value.includes("@") ? "email" : "phone";
}

export function assertRole(role: string): Role {
  if (role === "customer" || role === "worker" || role === "administrator") {
    return role;
  }
  throw new InvalidAccount();
}
