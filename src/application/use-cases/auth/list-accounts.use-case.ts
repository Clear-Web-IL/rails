import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import { AuthorizationError } from "@/src/entities/errors/common";
import { accountProfileSchema, type AccountProfile } from "@/src/entities/models/account";
import { canAdminister, type Principal } from "@/src/entities/models/principal";

export type IListAccountsUseCase = ReturnType<typeof listAccountsUseCase>;

export const listAccountsUseCase =
  (accountsRepository: IAccountsRepository) =>
  async (principal: Principal): Promise<AccountProfile[]> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    return (await accountsRepository.list()).map((account) => accountProfileSchema.parse(account));
  };
