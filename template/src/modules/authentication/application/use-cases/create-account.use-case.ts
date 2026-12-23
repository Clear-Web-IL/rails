import { Forbidden } from "@/src/core/errors";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import {
  assertPassword,
  assertRole,
  normalizeEmail,
} from "@/src/modules/authentication/entities/account";
import {
  canAdminister,
  type Principal,
} from "@/src/modules/authentication/entities/principal";

export const createAccount =
  (identities: IdentityRepository) =>
  async (
    principal: Principal,
    input: { email: string; password: string; role: string },
  ) => {
    if (!canAdminister(principal)) throw new Forbidden();
    return identities.createAccount({
      role: assertRole(input.role),
      email: normalizeEmail(input.email),
      password: assertPassword(input.password),
    });
  };

export type CreateAccount = ReturnType<typeof createAccount>;
