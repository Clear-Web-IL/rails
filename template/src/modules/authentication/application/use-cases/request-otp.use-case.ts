import { OtpUnavailable, TooManyRequests } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import type { OtpDelivery } from "@/src/modules/authentication/application/repositories/otp-delivery.port";
import {
  OTP_MESSAGE,
  OTP_TTL_MS,
  normalizeIdentifier,
  type IdentifierKind,
  type OtpPurpose,
} from "@/src/modules/authentication/entities/account";

export const requestOtp =
  (
    identities: IdentityRepository,
    clock: () => number,
    delivery: OtpDelivery,
    retentionDays: () => Promise<number> = async () => 30,
  ) =>
  async (input: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    key?: string;
  }) => {
    await identities.anonymizeExpiredGuests(clock(), await retentionDays());
    const value = normalizeIdentifier(input.kind, input.value);
    const issued = delivery.issue({
      identifier: value,
      channel: input.kind === "phone" ? "sms" : "email",
      key: `${input.key ?? "local"}:${value}`,
      now: clock(),
    });
    if (issued.status === 429) throw new TooManyRequests();
    if (issued.status === 404 || !issued.code) throw new OtpUnavailable();
    await identities.saveOtp({
      kind: input.kind,
      value,
      purpose: input.purpose,
      code: issued.code,
      expiresAt: clock() + OTP_TTL_MS,
    });
    return {
      message: OTP_MESSAGE,
      otp: issued.reveal,
    };
  };

export type RequestOtp = ReturnType<typeof requestOtp>;
