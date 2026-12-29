import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";
import {
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { Account } from "@/src/entities/models/account";
import type { IdentifierKind } from "@/src/entities/models/otp-challenge";
import type { Principal } from "@/src/entities/models/principal";

export type IAddIdentifierUseCase = ReturnType<typeof addIdentifierUseCase>;

const MAX_OTP_ATTEMPTS = 5;

export const addIdentifierUseCase =
  (
    accountsRepository: IAccountsRepository,
    otpChallengesRepository: IOtpChallengesRepository,
    otpService: IOtpService,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    kind: IdentifierKind,
    value: string,
    code: string,
  ): Promise<Account> => {
    if (principal.guest) {
      throw new AuthorizationError("Guests cannot add an identifier");
    }

    const challenge = await otpChallengesRepository.get(
      kind,
      value,
      "add-identifier",
    );
    const matches = challenge
      ? await otpService.verify(code, challenge.codeHash)
      : false;
    const consumed = await otpChallengesRepository.consume(
      kind,
      value,
      "add-identifier",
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

    const updated = await accountsRepository.update(principal.id, {
      [kind]: value,
    });
    if (!updated) {
      throw new NotFoundError("Account not found");
    }
    return updated;
  };
