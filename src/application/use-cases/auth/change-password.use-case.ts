import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";
import {
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { Principal } from "@/src/entities/models/principal";

export type IChangePasswordUseCase = ReturnType<typeof changePasswordUseCase>;

export const changePasswordUseCase =
  (
    accountsRepository: IAccountsRepository,
    passwordHasher: IPasswordHasher,
  ) =>
  async (
    principal: Principal,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> => {
    if (principal.guest) {
      throw new AuthorizationError("Guests cannot change a password");
    }

    const account = await accountsRepository.getById(principal.id);
    if (!account || !account.passwordHash) {
      throw new NotFoundError("Account not found");
    }
    if (!(await passwordHasher.verify(currentPassword, account.passwordHash))) {
      throw new AuthenticationError("Invalid credentials");
    }

    await accountsRepository.updatePasswordHash(
      account.id,
      await passwordHasher.hash(newPassword),
    );
  };
