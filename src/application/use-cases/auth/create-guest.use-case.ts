import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";
import {
  AuthenticationError,
  AuthorizationError,
} from "@/src/entities/errors/common";
import {
  identifierFromContact,
  type CreateGuestAccount,
} from "@/src/entities/models/account";
import type { Principal } from "@/src/entities/models/principal";
import type { Session } from "@/src/entities/models/session";

export type ICreateGuestUseCase = ReturnType<typeof createGuestUseCase>;

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export type CreateGuestInput = CreateGuestAccount & { code: string };

export const createGuestUseCase =
  (
    accountsRepository: IAccountsRepository,
    sessionsRepository: ISessionsRepository,
    workersRepository: IWorkersRepository,
    settingsRepository: ISettingsRepository,
    otpChallengesRepository: IOtpChallengesRepository,
    otpService: IOtpService,
    clockService: IClockService,
  ) =>
  async (
    input: CreateGuestInput,
  ): Promise<{ principal: Principal; session: Session }> => {
    const settings = await settingsRepository.get();
    if (!settings.guestBookingEnabled) {
      throw new AuthorizationError("Guest booking is disabled");
    }

    const identifier = identifierFromContact(input);
    const challenge = await otpChallengesRepository.get(
      identifier.kind,
      identifier.value,
      "guest",
    );
    const matches = challenge
      ? await otpService.verify(input.code, challenge.codeHash)
      : false;
    const consumed = await otpChallengesRepository.consume(
      identifier.kind,
      identifier.value,
      "guest",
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

    const account = await accountsRepository.create({
      email: input.email,
      phone: input.phone,
      displayName: input.displayName,
      passwordHash: null,
      guest: true,
      roles: ["customer"],
      createdAt: clockService.now(),
    });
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
