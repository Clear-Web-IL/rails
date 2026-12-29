import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";
import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";
import {
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import { identifierFromContact } from "@/src/entities/models/account";
import type { Principal } from "@/src/entities/models/principal";

export type IConvertGuestUseCase = ReturnType<typeof convertGuestUseCase>;

const MAX_OTP_ATTEMPTS = 5;

export const convertGuestUseCase =
  (
    accountsRepository: IAccountsRepository,
    workersRepository: IWorkersRepository,
    otpChallengesRepository: IOtpChallengesRepository,
    passwordHasher: IPasswordHasher,
    otpService: IOtpService,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    password: string,
    code: string,
  ): Promise<Principal> => {
    if (!principal.guest) {
      throw new AuthorizationError("Only guests can convert an account");
    }

    const account = await accountsRepository.getById(principal.id);
    if (!account) {
      throw new NotFoundError("Account not found");
    }

    const identifier = identifierFromContact(account);
    const challenge = await otpChallengesRepository.get(
      identifier.kind,
      identifier.value,
      "register",
    );
    const matches = challenge
      ? await otpService.verify(code, challenge.codeHash)
      : false;
    const consumed = await otpChallengesRepository.consume(
      identifier.kind,
      identifier.value,
      "register",
      clockService.now(),
      MAX_OTP_ATTEMPTS,
      challenge?.codeHash ?? "",
      matches,
    );
    if (consumed === "locked") {
      throw new AuthenticationError("Too many attempts");
    }
    if (consumed !== "ok") {
      throw new AuthenticationError("Invalid or expired code");
    }

    const converted = await accountsRepository.convertToRegistered(
      account.id,
      await passwordHasher.hash(password),
    );
    if (!converted) {
      throw new NotFoundError("Account not found");
    }

    const workers = await workersRepository.list();
    return {
      id: converted.id,
      roles: converted.roles,
      workerIds: workers
        .filter((worker) => worker.accountId === converted.id)
        .map((worker) => worker.id),
      guest: converted.guest,
    };
  };
