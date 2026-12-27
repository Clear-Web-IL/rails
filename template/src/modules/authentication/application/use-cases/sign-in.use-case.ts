import { Unauthenticated } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import {
  SESSION_TTL_MS,
  identifierKindOf,
  normalizeIdentifier,
} from "@/src/modules/authentication/entities/account";

export const signInWithPassword =
  (identities: IdentityRepository, clock: () => number) =>
  async (identifier: string, password: string) => {
    let kind = identifierKindOf(identifier);
    let normalized: string;
    try {
      normalized = normalizeIdentifier(kind, identifier);
    } catch {
      throw new Unauthenticated("invalid_credentials");
    }
    const identity = await identities.authenticateIdentifier(
      kind,
      normalized,
      password,
    );
    if (!identity) throw new Unauthenticated("invalid_credentials");
    const token = await identities.createSession(
      identity.id,
      clock() + SESSION_TTL_MS,
    );
    return { token, identity };
  };

export type SignInWithPassword = ReturnType<typeof signInWithPassword>;
