import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpConsumer } from "@/src/application/services/otp-consumer.service.interface";
import { AuthenticationError } from "@/src/entities/errors/common";
import {
  normalizeIdentifier,
  type IdentifierKind,
} from "@/src/entities/models/otp-challenge";
import { principalFromAccount, type Principal } from "@/src/entities/models/principal";
import { SESSION_TTL_MS, type Session } from "@/src/entities/models/session";

export type ISignInWithOtpUseCase = ReturnType<typeof signInWithOtpUseCase>;

export const signInWithOtpUseCase =
  (
    accountsRepository: IAccountsRepository,
    sessionsRepository: ISessionsRepository,
    workersRepository: IWorkersRepository,
    otpConsumer: IOtpConsumer,
    clockService: IClockService,
  ) =>
  async (input: {
    kind: IdentifierKind;
    value: string;
    code: string;
  }): Promise<{ principal: Principal; session: Session }> => otpConsumer.run(async () => {
    const value = normalizeIdentifier(input.kind, input.value);
    const account =
      input.kind === "email"
        ? await accountsRepository.getByEmail(value)
        : await accountsRepository.getByPhone(value);
    if (!account || account.guest) {
      throw new AuthenticationError("Invalid credentials");
    }

    return {
      kind: input.kind,
      value,
      purpose: "sign-in",
      code: input.code,
      now: clockService.now(),
      execute: async () => {
        const session = await sessionsRepository.create({
          accountId: account.id,
          expiresAt: clockService.now() + SESSION_TTL_MS,
        });
        const workers = await workersRepository.list();
        return { principal: principalFromAccount(account, workers), session };
      },
    };
  });
