import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";
import { AuthenticationError } from "@/src/entities/errors/common";
import {
  identifierFromContact,
  signInAccountSchema,
  type SignInAccount,
} from "@/src/entities/models/account";
import { principalFromAccount, type Principal } from "@/src/entities/models/principal";
import { SESSION_TTL_MS, type Session } from "@/src/entities/models/session";

export type ISignInUseCase = ReturnType<typeof signInUseCase>;

export const signInUseCase =
  (
    accountsRepository: IAccountsRepository,
    sessionsRepository: ISessionsRepository,
    workersRepository: IWorkersRepository,
    passwordHasher: IPasswordHasher,
    clockService: IClockService,
  ) =>
  async (
    input: SignInAccount,
  ): Promise<{ principal: Principal; session: Session }> => {
    const parsed = signInAccountSchema.parse(input);
    const identifier = identifierFromContact(parsed);
    const account =
      identifier.kind === "email"
        ? await accountsRepository.getByEmail(identifier.value)
        : await accountsRepository.getByPhone(identifier.value);

    if (!account || account.guest || !account.passwordHash) {
      throw new AuthenticationError("Invalid credentials");
    }
    if (!(await passwordHasher.verify(parsed.password, account.passwordHash))) {
      throw new AuthenticationError("Invalid credentials");
    }

    const session = await sessionsRepository.create({
      accountId: account.id,
      expiresAt: clockService.now() + SESSION_TTL_MS,
    });
    const workers = await workersRepository.list();
    return { principal: principalFromAccount(account, workers), session };
  };
