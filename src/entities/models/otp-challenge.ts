import { z } from "zod";

import { AuthenticationError } from "@/src/entities/errors/common";

export const identifierKindSchema = z.enum(["email", "phone"]);

export type IdentifierKind = z.infer<typeof identifierKindSchema>;

export const otpPurposeSchema = z.enum([
  "guest",
  "sign-in",
  "register",
  "add-identifier",
  "transfer",
]);

export type OtpPurpose = z.infer<typeof otpPurposeSchema>;

export const OTP_TTL_MS = 10 * 60 * 1000;
export const MAX_OTP_ATTEMPTS = 5;

export const otpChallengeSchema = z.object({
  kind: identifierKindSchema,
  value: z.string().min(1),
  purpose: otpPurposeSchema,
  codeHash: z.string().min(1),
  expiresAt: z.number().finite(),
  attempts: z.number().int().nonnegative(),
});

export type OtpChallenge = z.infer<typeof otpChallengeSchema>;

export const requestOtpSchema = otpChallengeSchema
  .pick({
    kind: true,
    value: true,
    purpose: true,
  })
  .superRefine((input, context) => {
    const value =
      input.kind === "email" ? input.value.trim().toLowerCase() : input.value.trim();
    const valid =
      input.kind === "email"
        ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        : /^\d{9,15}$/.test(value);
    if (!valid) {
      context.addIssue({
        code: "custom",
        message: "Identifier is invalid",
      });
    }
  })
  .transform((input) => ({
    ...input,
    value:
      input.kind === "email" ? input.value.trim().toLowerCase() : input.value.trim(),
  }));

export type RequestOtp = z.infer<typeof requestOtpSchema>;

export const otpCodeSchema = requestOtpSchema.and(
  z.object({
    code: z.string().min(1),
  }),
);

export type OtpCode = z.infer<typeof otpCodeSchema>;

export function normalizeIdentifier(
  kind: IdentifierKind,
  value: string,
): string {
  return kind === "email" ? value.trim().toLowerCase() : value.trim();
}

export function rejectOtp(
  result: "missing" | "expired" | "locked" | "mismatch",
): never {
  if (result === "locked") {
    throw new AuthenticationError("Too many attempts");
  }
  throw new AuthenticationError("Invalid or expired code");
}
