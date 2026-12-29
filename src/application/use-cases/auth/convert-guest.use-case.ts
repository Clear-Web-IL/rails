import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpConsumer } from "@/src/application/services/otp-consumer.service.interface";
import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";
import {
  AuthorizationError,
  InputParseError,
  NotFoundError,
} from "@/src/entities/errors/common";
import {
  identifierFromContact,
  passwordSchema,
} from "@/src/entities/models/account";
import { principalFromAccount, type Principal } from "@/src/entities/models/principal";
import { SESSION_TTL_MS, type Session } from "@/src/entities/models/session";

export type IConvertGuestUseCase = ReturnType<typeof convertGuestUseCase>;

export const convertGuestUseCase =
  (
    accountsRepository: IAccountsRepository,
    sessionsRepository: ISessionsRepository,
    workersRepository: IWorkersRepository,
    otpConsumer: IOtpConsumer,
    passwordHasher: IPasswordHasher,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    password: string,
    code: string,
  ): Promise<{ principal: Principal; session: Session }> => otpConsumer.run(async () => {
    if (!passwordSchema.safeParse(password).success) {
      throw new InputParseError("Password must be 8 to 128 characters");
    }

    const account = await accountsRepository.getById(principal.id);
    if (!account) {
      throw new NotFoundError("Account not found");
    }
    if (!account.guest) {
      throw new AuthorizationError("Only guests can convert an account");
    }

    return {
      ...identifierFromContact(account),
      purpose: "register",
      code,
      now: clockService.now(),
      execute: async () => {
        const converted = await accountsRepository.convertToRegistered(
          account.id,
          await passwordHasher.hash(password),
        );
        if (!converted) throw new NotFoundError("Account not found");
        await sessionsRepository.deleteByAccountId(converted.id);
        const session = await sessionsRepository.create({
          accountId: converted.id,
          expiresAt: clockService.now() + SESSION_TTL_MS,
        });
        const workers = await workersRepository.list();
        return { principal: principalFromAccount(converted, workers), session };
      },
    };
  });
