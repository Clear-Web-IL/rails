import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import {
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { Account, Role } from "@/src/entities/models/account";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";

export type IUpdateAccountUseCase = ReturnType<typeof updateAccountUseCase>;

export type UpdateAccountInput = {
  displayName?: string;
  roles?: Role[];
};

export const updateAccountUseCase =
  (accountsRepository: IAccountsRepository) =>
  async (
    principal: Principal,
    accountId: string,
    input: UpdateAccountInput,
  ): Promise<Account> => {
    const self = principal.id === accountId;
    if (!self && !canAdminister(principal)) {
      throw new AuthorizationError("Cannot update this account");
    }
    if (input.roles && !canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    if (!input.displayName && !input.roles) {
      const current = await accountsRepository.getById(accountId);
      if (!current) {
        throw new NotFoundError("Account not found");
      }
      return current;
    }

    const updated = await accountsRepository.update(accountId, {
      ...(input.displayName ? { displayName: input.displayName } : {}),
      ...(input.roles ? { roles: input.roles } : {}),
    });
    if (!updated) {
      throw new NotFoundError("Account not found");
    }
    return updated;
  };
