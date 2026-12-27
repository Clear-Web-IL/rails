import { Unauthenticated } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import {
  GUEST_SESSION_TTL_MS,
  SESSION_TTL_MS,
  VERIFICATION_TTL_MS,
  normalizeIdentifier,
  type IdentifierKind,
  type OtpPurpose,
} from "@/src/modules/authentication/entities/account";

export const verifyOtp =
  (identities: IdentityRepository, clock: () => number) =>
  async (input: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    code: string;
  }) => {
    const value = normalizeIdentifier(input.kind, input.value);
    const ok = await identities.consumeOtp({
      kind: input.kind,
      value,
      purpose: input.purpose,
      code: input.code.trim(),
      now: clock(),
    });
    if (!ok) throw new Unauthenticated("otp_invalid");
    if (input.purpose === "guest" || input.purpose === "sign-in") {
      const existing = await identities.findByIdentifier(input.kind, value);
      if (existing && !existing.guest) {
        const token = await identities.createSession(
          existing.identityId,
          clock() + SESSION_TTL_MS,
        );
        const identity = await identities.findByToken(token);
        if (!identity) throw new Unauthenticated();
        return { token, identity };
      }
      if (input.purpose === "sign-in") {
        if (!existing) throw new Unauthenticated();
        const token = await identities.createSession(
          existing.identityId,
          clock() + GUEST_SESSION_TTL_MS,
        );
        const identity = await identities.findByToken(token);
        if (!identity) throw new Unauthenticated();
        return { token, identity };
      }
      const identity = await identities.createGuest(input.kind, value);
      const token = await identities.createSession(
        identity.id,
        clock() + GUEST_SESSION_TTL_MS,
      );
      return { token, identity };
    }
    const verificationToken = await identities.createVerification({
      kind: input.kind,
      value,
      purpose: input.purpose,
      expiresAt: clock() + VERIFICATION_TTL_MS,
    });
    return { verificationToken };
  };

export type VerifyOtp = ReturnType<typeof verifyOtp>;
