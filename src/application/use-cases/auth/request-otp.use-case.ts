import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpDeliveryService } from "@/src/application/services/otp-delivery.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";
import type { RequestOtp } from "@/src/entities/models/otp-challenge";

export type IRequestOtpUseCase = ReturnType<typeof requestOtpUseCase>;

const OTP_TTL_MS = 10 * 60 * 1000;

export const requestOtpUseCase =
  (
    otpChallengesRepository: IOtpChallengesRepository,
    otpService: IOtpService,
    otpDeliveryService: IOtpDeliveryService,
    clockService: IClockService,
  ) =>
  async (input: RequestOtp): Promise<void> => {
    const code = otpService.generateCode();
    await otpChallengesRepository.save({
      kind: input.kind,
      value: input.value,
      purpose: input.purpose,
      codeHash: await otpService.hash(code),
      expiresAt: clockService.now() + OTP_TTL_MS,
      attempts: 0,
    });
    await otpDeliveryService.send(input.kind, input.value, code);
  };
