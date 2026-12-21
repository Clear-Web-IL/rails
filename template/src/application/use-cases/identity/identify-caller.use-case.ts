import { Unauthenticated } from "../../../entities/errors/appointment";
import type { IdentityRepository } from "../../repositories/identity.repository.interface";

export const identifyCaller =
  (identities: IdentityRepository) => async (token: string | null) => {
    if (!token) throw new Unauthenticated();
    const principal = await identities.findByToken(token);
    if (!principal) throw new Unauthenticated();
    return principal;
  };

export type IdentifyCaller = ReturnType<typeof identifyCaller>;
