import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import { AuthenticationError } from "@/src/entities/errors/common";
import { principalFromAccount, type Principal } from "@/src/entities/models/principal";

export type IGetPrincipalUseCase = ReturnType<typeof getPrincipalUseCase>;

export const getPrincipalUseCase =
  (
    sessionsRepository: ISessionsRepository,
    accountsRepository: IAccountsRepository,
    workersRepository: IWorkersRepository,
    clockService: IClockService,
  ) =>
  async (sessionId: string): Promise<Principal> => {
    const session = await sessionsRepository.getById(sessionId);
    if (!session || session.expiresAt <= clockService.now()) {
      if (session) {
        await sessionsRepository.delete(session.id);
      }
      throw new AuthenticationError("Session is missing or expired");
    }

    const account = await accountsRepository.getById(session.accountId);
    if (!account) {
      await sessionsRepository.delete(session.id);
      throw new AuthenticationError("Session is missing or expired");
    }

    const workers = await workersRepository.list();
    return principalFromAccount(account, workers);
  };
