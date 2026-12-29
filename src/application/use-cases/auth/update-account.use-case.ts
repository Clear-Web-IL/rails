import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import {
  accountProfileSchema,
  isCustomerOnly,
  type AccountProfile,
  type Role,
} from "@/src/entities/models/account";
import { canAdminister, type Principal } from "@/src/entities/models/principal";

export type IUpdateAccountUseCase = ReturnType<typeof updateAccountUseCase>;

export type UpdateAccountInput = {
  displayName?: string;
  roles?: Role[];
};

export const updateAccountUseCase =
  (
    accountsRepository: IAccountsRepository,
    workersRepository: IWorkersRepository,
  ) =>
  async (
    principal: Principal,
    accountId: string,
    input: UpdateAccountInput,
  ): Promise<AccountProfile> => {
    const self = principal.id === accountId;
    if (!self && !canAdminister(principal)) {
      throw new AuthorizationError("Cannot update this account");
    }
    if (input.roles && !canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }

    const current = await accountsRepository.getById(accountId);
    if (!current) {
      throw new NotFoundError("Account not found");
    }
    if (current.guest && input.roles && !isCustomerOnly(input.roles)) {
      throw new ConflictError("Guests can only have the customer role");
    }

    if (!input.displayName && !input.roles) {
      return accountProfileSchema.parse(current);
    }

    if (
      input.roles &&
      !current.guest &&
      current.roles.includes("administrator") &&
      !input.roles.includes("administrator")
    ) {
      const accounts = await accountsRepository.list();
      if (!accounts.some((account) =>
        account.id !== accountId &&
        !account.guest &&
        account.roles.includes("administrator")
      )) {
        throw new ConflictError("At least one administrator is required");
      }
    }

    if (input.roles && !input.roles.includes("worker")) {
      const workers = await workersRepository.list();
      if (workers.some((worker) => worker.accountId === accountId)) {
        throw new ConflictError("Remove the worker profile before removing the worker role");
      }
    }

    const updated = await accountsRepository.update(accountId, {
      ...(input.displayName ? { displayName: input.displayName } : {}),
      ...(input.roles ? { roles: input.roles } : {}),
    });
    if (!updated) {
      throw new NotFoundError("Account not found");
    }
    return accountProfileSchema.parse(updated);
  };
