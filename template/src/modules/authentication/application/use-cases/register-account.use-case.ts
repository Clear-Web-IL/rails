import { Unauthenticated } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import {
  SESSION_TTL_MS,
  assertPassword,
  identifierKindOf,
  normalizeEmail,
  normalizeIdentifier,
} from "@/src/modules/authentication/entities/account";

export const registerAccount =
  (identities: IdentityRepository, clock: () => number) =>
  async (input: {
    email?: string;
    identifier?: string;
    password: string;
    verificationToken?: string;
  }) => {
    const password = assertPassword(input.password);
    let kind = identifierKindOf(input.identifier ?? input.email ?? "");
    let value: string;
    if (input.verificationToken) {
      const verified = await identities.consumeVerification(
        input.verificationToken,
        "register",
        clock(),
      );
      if (!verified) throw new Unauthenticated();
      kind = verified.kind;
      value = verified.value;
    } else if (input.email) {
      value = normalizeEmail(input.email);
      kind = "email";
    } else if (input.identifier) {
      value = normalizeIdentifier(kind, input.identifier);
    } else {
      throw new Unauthenticated();
    }
    const identity = await identities.createRegisteredAccount({
      kind,
      value,
      password,
    });
    const token = await identities.createSession(
      identity.id,
      clock() + SESSION_TTL_MS,
    );
    return { token, identity };
  };

export type RegisterAccount = ReturnType<typeof registerAccount>;
