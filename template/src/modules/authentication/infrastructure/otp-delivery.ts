import { randomInt } from "node:crypto";
import type {
  OtpDelivery,
  OtpIssueResult,
} from "@/src/modules/authentication/application/repositories/otp-delivery.port";

const WINDOW_MS = 60_000;
const LIMIT = 5;
const hits = new Map<string, number[]>();
const memoryCodes = new Map<string, string>();

export type OtpDeliveryMode = "memory" | "log";

export function otpDeliveryMode(
  value = process.env.OTP_DELIVERY,
): OtpDeliveryMode | null {
  if (value === "memory" || value === "log") return value;
  return null;
}

export function otpEnabled() {
  return otpDeliveryMode() !== null;
}

export function rememberOtp(identifier: string, code: string) {
  memoryCodes.set(identifier, code);
}

export function readMemoryOtp(identifier: string) {
  return memoryCodes.get(identifier) ?? null;
}

export function createOtpCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function deliverOtp(
  input: { identifier: string; code: string; channel: string },
  key: string,
  now = Date.now(),
) {
  const mode = otpDeliveryMode();
  if (!mode) return { status: 404 as const };
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return { status: 429 as const };
  }
  recent.push(now);
  hits.set(key, recent);
  if (mode === "memory") rememberOtp(input.identifier, input.code);
  if (mode === "log") {
    console.log(
      JSON.stringify({
        level: "info",
        event: "otp_delivered",
        channel: input.channel,
        time: new Date(now).toISOString(),
      }),
    );
  }
  return { status: 202 as const, delivered: true };
}

export function createOtpDelivery(): OtpDelivery {
  return {
    issue(input) {
      const code = createOtpCode();
      const delivered = deliverOtp(
        { identifier: input.identifier, code, channel: input.channel },
        input.key,
        input.now,
      );
      const result: OtpIssueResult = { status: delivered.status };
      if (delivered.status !== 202) return result;
      return {
        status: 202,
        code,
        reveal: process.env.OTP_DELIVERY === "memory" ? code : undefined,
      };
    },
  };
}

export function resetOtpLimits() {
  hits.clear();
  memoryCodes.clear();
}
