import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import { NotFoundError } from "@/src/entities/errors/common";
import { accountProfileSchema, type AccountProfile } from "@/src/entities/models/account";
import type { Principal } from "@/src/entities/models/principal";

export type IGetAccountUseCase = ReturnType<typeof getAccountUseCase>;

export const getAccountUseCase =
  (accountsRepository: IAccountsRepository) =>
  async (principal: Principal): Promise<AccountProfile> => {
    const account = await accountsRepository.getById(principal.id);
    if (!account) {
      throw new NotFoundError("Account not found");
    }
    return accountProfileSchema.parse(account);
  };
