import { Unauthenticated } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import {
  SESSION_TTL_MS,
  normalizeEmail,
} from "@/src/modules/authentication/entities/account";

export const signInWithPassword =
  (identities: IdentityRepository, clock: () => number) =>
  async (email: string, password: string) => {
    let normalized: string;
    try {
      normalized = normalizeEmail(email);
    } catch {
      throw new Unauthenticated();
    }
    const identity = await identities.authenticate(normalized, password);
    if (!identity) throw new Unauthenticated();
    const token = await identities.createSession(
      identity.id,
      clock() + SESSION_TTL_MS,
    );
    return { token, identity };
  };

export type SignInWithPassword = ReturnType<typeof signInWithPassword>;
