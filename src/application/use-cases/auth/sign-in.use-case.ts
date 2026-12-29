import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";
import { AuthenticationError } from "@/src/entities/errors/common";
import type { SignInAccount } from "@/src/entities/models/account";
import type { Principal } from "@/src/entities/models/principal";
import type { Session } from "@/src/entities/models/session";

export type ISignInUseCase = ReturnType<typeof signInUseCase>;

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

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
    const account = input.email
      ? await accountsRepository.getByEmail(input.email)
      : await accountsRepository.getByPhone(input.phone);

    if (!account || account.guest || !account.passwordHash) {
      throw new AuthenticationError("Invalid credentials");
    }
    if (!(await passwordHasher.verify(input.password, account.passwordHash))) {
      throw new AuthenticationError("Invalid credentials");
    }

    const session = await sessionsRepository.create({
      accountId: account.id,
      expiresAt: clockService.now() + SESSION_TTL_MS,
    });
    const workers = await workersRepository.list();
    return {
      principal: {
        id: account.id,
        roles: account.roles,
        workerIds: workers
          .filter((worker) => worker.accountId === account.id)
          .map((worker) => worker.id),
        guest: account.guest,
      },
      session,
    };
  };
