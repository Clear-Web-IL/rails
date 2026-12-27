import { Unauthenticated } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import { assertPassword } from "@/src/modules/authentication/entities/account";

export const resetPassword =
  (identities: IdentityRepository, clock: () => number) =>
  async (token: string, password: string) => {
    const next = assertPassword(password);
    const identityId = await identities.consumeRecovery(token, clock());
    if (!identityId) throw new Unauthenticated("invalid_recovery_token");
    await identities.updatePassword(identityId, next);
    await identities.deleteSessionsFor(identityId);
  };

export type ResetPassword = ReturnType<typeof resetPassword>;
