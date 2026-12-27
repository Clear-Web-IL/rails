import { AccountExists, Unauthenticated } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import {
  GUEST_SESSION_TTL_MS,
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
    if (input.purpose === "guest") {
      let identity;
      try {
        identity = await identities.createGuest(input.kind, value);
      } catch (error) {
        if (error instanceof AccountExists) throw new Unauthenticated();
        throw error;
      }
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
