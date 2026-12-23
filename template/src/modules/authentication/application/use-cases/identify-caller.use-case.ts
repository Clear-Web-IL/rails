import { Unauthenticated } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";

export const identifyCaller =
  (identities: IdentityRepository) => async (token: string | null) => {
    if (!token) throw new Unauthenticated();
    const principal = await identities.findByToken(token);
    if (!principal) throw new Unauthenticated();
    return principal;
  };

export type IdentifyCaller = ReturnType<typeof identifyCaller>;
