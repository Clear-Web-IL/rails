import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type {
  IOtpConsumer,
  OtpAction,
} from "@/src/application/services/otp-consumer.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";
import type { IUnitOfWork } from "@/src/application/services/unit-of-work.service.interface";
import {
  MAX_OTP_ATTEMPTS,
  normalizeIdentifier,
  rejectOtp,
} from "@/src/entities/models/otp-challenge";

export class OtpConsumerService implements IOtpConsumer {
  constructor(
    private readonly otpChallengesRepository: IOtpChallengesRepository,
    private readonly otpService: IOtpService,
    private readonly unitOfWork: IUnitOfWork,
  ) {}

  async run<T>(prepare: () => Promise<OtpAction<T>>): Promise<T> {
    const outcome = await this.unitOfWork.run(async () => {
      const { kind, value, purpose, code, now, execute } = await prepare();
      const identifier = normalizeIdentifier(kind, value);
      const challenge = await this.otpChallengesRepository.get(
        kind,
        identifier,
        purpose,
      );
      const matches = challenge
        ? await this.otpService.verify(code, challenge.codeHash)
        : false;
      const status = await this.otpChallengesRepository.consume(
        kind,
        identifier,
        purpose,
        now,
        MAX_OTP_ATTEMPTS,
        challenge?.codeHash ?? "",
        matches,
      );
      // Commit rejected attempts, but roll back a matching code if execute fails.
      if (status !== "ok") return { status } as const;
      return { status, value: await execute() } as const;
    });
    return outcome.status === "ok" ? outcome.value : rejectOtp(outcome.status);
  }
}
