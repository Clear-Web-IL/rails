import { z } from "zod";

import type { IGetPrincipalUseCase } from "@/src/application/use-cases/auth/get-principal.use-case";
import type { ISignInUseCase } from "@/src/application/use-cases/auth/sign-in.use-case";
import type { ISignOutUseCase } from "@/src/application/use-cases/auth/sign-out.use-case";
import { AuthenticationError, InputParseError } from "@/src/entities/errors/common";
import { signInAccountSchema } from "@/src/entities/models/account";

const signInInputSchema = z.strictObject({
  email: z.string().default(""),
  phone: z.string().default(""),
  password: z.string().max(128),
}).pipe(signInAccountSchema);

export type ISignInController = ReturnType<typeof signInController>;
export type ISignOutController = ReturnType<typeof signOutController>;
export type IGetPrincipalController = ReturnType<typeof getPrincipalController>;

export const signInController =
  (signIn: ISignInUseCase) =>
  async (input: unknown) => {
    const parsed = signInInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new InputParseError("Provide either an email or a phone and a valid password", {
        cause: parsed.error,
      });
    }

    const { principal, session } = await signIn(parsed.data);
    return { principal, sessionId: session.id, expiresAt: session.expiresAt };
  };

export const signOutController =
  (signOut: ISignOutUseCase) =>
  async (sessionId: string | undefined) => {
    if (sessionId) await signOut(sessionId);
  };

export const getPrincipalController =
  (getPrincipal: IGetPrincipalUseCase) =>
  async (sessionId: string | undefined) => {
    if (!sessionId) throw new AuthenticationError("Session is missing or expired");
    return getPrincipal(sessionId);
  };
