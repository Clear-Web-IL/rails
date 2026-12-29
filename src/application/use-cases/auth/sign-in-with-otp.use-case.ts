import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";
import { AuthenticationError } from "@/src/entities/errors/common";
import type { VerifyOtp } from "@/src/entities/models/otp-challenge";
import type { Principal } from "@/src/entities/models/principal";
import type { Session } from "@/src/entities/models/session";

export type ISignInWithOtpUseCase = ReturnType<typeof signInWithOtpUseCase>;

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export const signInWithOtpUseCase =
  (
    accountsRepository: IAccountsRepository,
    sessionsRepository: ISessionsRepository,
    workersRepository: IWorkersRepository,
    otpChallengesRepository: IOtpChallengesRepository,
    otpService: IOtpService,
    clockService: IClockService,
  ) =>
  async (
    input: Omit<VerifyOtp, "purpose">,
  ): Promise<{ principal: Principal; session: Session }> => {
    const challenge = await otpChallengesRepository.get(
      input.kind,
      input.value,
      "sign-in",
    );
    const matches = challenge
      ? await otpService.verify(input.code, challenge.codeHash)
      : false;
    const consumed = await otpChallengesRepository.consume(
      input.kind,
      input.value,
      "sign-in",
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

    const account =
      input.kind === "email"
        ? await accountsRepository.getByEmail(input.value)
        : await accountsRepository.getByPhone(input.value);
    if (!account || account.guest) {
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
