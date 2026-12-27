import { z } from "zod";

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

export const otpChallengeSchema = z.object({
  kind: identifierKindSchema,
  value: z.string().min(1),
  purpose: otpPurposeSchema,
  codeHash: z.string().min(1),
  expiresAt: z.number().finite(),
  attempts: z.number().int().nonnegative(),
});

export type OtpChallenge = z.infer<typeof otpChallengeSchema>;

export const requestOtpSchema = otpChallengeSchema.pick({
  kind: true,
  value: true,
  purpose: true,
});

export type RequestOtp = z.infer<typeof requestOtpSchema>;

export const verifyOtpSchema = requestOtpSchema.extend({
  code: z.string().min(1),
});

export type VerifyOtp = z.infer<typeof verifyOtpSchema>;
