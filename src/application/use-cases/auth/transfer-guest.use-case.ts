import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";
import {
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { IdentifierKind } from "@/src/entities/models/otp-challenge";
import type { Principal } from "@/src/entities/models/principal";

export type ITransferGuestUseCase = ReturnType<typeof transferGuestUseCase>;

const MAX_OTP_ATTEMPTS = 5;

export const transferGuestUseCase =
  (
    accountsRepository: IAccountsRepository,
    appointmentsRepository: IAppointmentsRepository,
    sessionsRepository: ISessionsRepository,
    otpChallengesRepository: IOtpChallengesRepository,
    otpService: IOtpService,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    kind: IdentifierKind,
    value: string,
    code: string,
  ): Promise<number> => {
    if (!principal.guest) {
      throw new AuthorizationError("Only guests can transfer appointments");
    }

    const challenge = await otpChallengesRepository.get(
      kind,
      value,
      "transfer",
    );
    const matches = challenge
      ? await otpService.verify(code, challenge.codeHash)
      : false;
    const consumed = await otpChallengesRepository.consume(
      kind,
      value,
      "transfer",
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

    const destination =
      kind === "email"
        ? await accountsRepository.getByEmail(value)
        : await accountsRepository.getByPhone(value);
    if (!destination || destination.guest) {
      throw new NotFoundError("Destination account not found");
    }

    const appointments = await appointmentsRepository.listByOwnerId(
      principal.id,
    );
    for (const appointment of appointments) {
      await appointmentsRepository.update(appointment.id, {
        ownerId: destination.id,
      });
    }

    await sessionsRepository.deleteByAccountId(principal.id);
    await accountsRepository.delete(principal.id);
    return appointments.length;
  };
