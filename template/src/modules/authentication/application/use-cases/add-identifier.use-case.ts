import { Forbidden, Unauthenticated } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import type { Principal } from "@/src/modules/authentication/entities/principal";
import { isGuest } from "@/src/modules/authentication/entities/principal";

export const addIdentifier =
  (identities: IdentityRepository, clock: () => number) =>
  async (principal: Principal, verificationToken: string) => {
    if (isGuest(principal) || principal.role !== "customer") {
      throw new Forbidden();
    }
    const verified = await identities.consumeVerification(
      verificationToken,
      "add-identifier",
      clock(),
    );
    if (!verified) throw new Unauthenticated();
    await identities.addIdentifier(
      principal.id,
      verified.kind,
      verified.value,
      clock(),
    );
    return { kind: verified.kind, value: verified.value };
  };

export type AddIdentifier = ReturnType<typeof addIdentifier>;
