import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import {
  RECOVERY_MESSAGE,
  RECOVERY_TTL_MS,
  normalizeEmail,
} from "@/src/modules/authentication/entities/account";

export const recoverAccount =
  (identities: IdentityRepository, clock: () => number) =>
  async (email: string) => {
    let normalized: string | null = null;
    try {
      normalized = normalizeEmail(email);
    } catch {
      return { message: RECOVERY_MESSAGE, token: null };
    }
    const account = await identities.findByEmail(normalized);
    if (!account || account.guest) return { message: RECOVERY_MESSAGE, token: null };
    const token = await identities.createRecovery(
      account.id,
      clock() + RECOVERY_TTL_MS,
    );
    return { message: RECOVERY_MESSAGE, token };
  };

export type RecoverAccount = ReturnType<typeof recoverAccount>;
