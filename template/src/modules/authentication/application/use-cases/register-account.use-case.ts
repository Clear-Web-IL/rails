import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import {
  SESSION_TTL_MS,
  assertPassword,
  normalizeEmail,
} from "@/src/modules/authentication/entities/account";

export const registerAccount =
  (identities: IdentityRepository, clock: () => number) =>
  async (input: { email: string; password: string }) => {
    const email = normalizeEmail(input.email);
    const password = assertPassword(input.password);
    const identity = await identities.createAccount({
      role: "customer",
      email,
      password,
    });
    const token = await identities.createSession(
      identity.id,
      clock() + SESSION_TTL_MS,
    );
    return { token, identity };
  };

export type RegisterAccount = ReturnType<typeof registerAccount>;
