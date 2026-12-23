import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";

export const signOut =
  (identities: IdentityRepository) => async (token: string | null) => {
    if (token) await identities.deleteSession(token);
  };

export type SignOut = ReturnType<typeof signOut>;
