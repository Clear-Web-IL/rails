import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpDeliveryService } from "@/src/application/services/otp-delivery.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";
import { AuthorizationError } from "@/src/entities/errors/common";
import type { Account } from "@/src/entities/models/account";
import {
  OTP_TTL_MS,
  otpChallengeSchema,
  requestOtpSchema,
  type RequestOtp,
} from "@/src/entities/models/otp-challenge";

export type IRequestOtpUseCase = ReturnType<typeof requestOtpUseCase>;

// Share the process-local queue between callers using the same repository.
const queues = new WeakMap<IOtpChallengesRepository, Map<string, Promise<void>>>();

function accountFor(
  accountsRepository: IAccountsRepository,
  input: RequestOtp,
) {
  return input.kind === "email"
    ? accountsRepository.getByEmail(input.value)
    : accountsRepository.getByPhone(input.value);
}

function assertPurpose(account: Account | null, purpose: RequestOtp["purpose"]) {
  if (purpose === "register" && account && !account.guest) {
    throw new AuthorizationError("This identifier already belongs to an account");
  }
  if (purpose === "guest" && account && !account.guest) {
    throw new AuthorizationError("This identifier belongs to a registered account");
  }
  if (
    (purpose === "sign-in" || purpose === "transfer") &&
    (!account || account.guest)
  ) {
    throw new AuthorizationError("No registered account matches this identifier");
  }
  if (purpose === "add-identifier" && account) {
    throw new AuthorizationError("This identifier already belongs to an account");
  }
}

export const requestOtpUseCase =
  (
    accountsRepository: IAccountsRepository,
    otpChallengesRepository: IOtpChallengesRepository,
    otpService: IOtpService,
    otpDeliveryService: IOtpDeliveryService,
    clockService: IClockService,
  ) => {
    const queue = queues.get(otpChallengesRepository) ?? new Map<string, Promise<void>>();
    queues.set(otpChallengesRepository, queue);

    return async (input: RequestOtp): Promise<void> => {
      const parsed = requestOtpSchema.parse(input);
      const key = JSON.stringify([parsed.kind, parsed.value, parsed.purpose]);
      const previous = queue.get(key);
      const turn = Promise.withResolvers<void>();
      queue.set(key, turn.promise);

      try {
        if (previous) await previous;
        const account = await accountFor(accountsRepository, parsed);
        assertPurpose(account, parsed.purpose);

        const code = otpService.generateCode();
        const challenge = otpChallengeSchema.parse({
          ...parsed,
          codeHash: await otpService.hash(code),
          expiresAt: clockService.now() + OTP_TTL_MS,
          attempts: 0,
        });

        // Keep the existing challenge usable until replacement delivery succeeds.
        await otpDeliveryService.send(parsed.kind, parsed.value, code);
        await otpChallengesRepository.save(challenge);
      } finally {
        if (queue.get(key) === turn.promise) queue.delete(key);
        turn.resolve();
      }
    };
  };
