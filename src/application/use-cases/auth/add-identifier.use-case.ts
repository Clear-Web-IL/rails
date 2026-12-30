import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpConsumer } from "@/src/application/services/otp-consumer.service.interface";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import { accountProfileSchema, type AccountProfile } from "@/src/entities/models/account";
import {
  requestOtpSchema,
  type IdentifierKind,
} from "@/src/entities/models/otp-challenge";
import type { Principal } from "@/src/entities/models/principal";

export type IAddIdentifierUseCase = ReturnType<typeof addIdentifierUseCase>;

export const addIdentifierUseCase =
  (
    accountsRepository: IAccountsRepository,
    otpConsumer: IOtpConsumer,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    kind: IdentifierKind,
    value: string,
    code: string,
  ): Promise<AccountProfile> => otpConsumer.run(async () => {
    const account = await accountsRepository.getById(principal.id);
    if (!account) {
      throw new NotFoundError("Account not found");
    }
    if (account.guest) {
      throw new AuthorizationError("Guests cannot add an identifier");
    }
    if (account[kind]) {
      throw new ConflictError("This account already has that identifier");
    }

    const parsed = requestOtpSchema.parse({
      kind,
      value,
      purpose: "add-identifier",
    });
    const taken =
      parsed.kind === "email"
        ? await accountsRepository.getByEmail(parsed.value)
        : await accountsRepository.getByPhone(parsed.value);
    if (taken) {
      throw new ConflictError("This identifier already belongs to an account");
    }

    return {
      ...parsed,
      code,
      now: clockService.now(),
      execute: async () => {
        const updated = await accountsRepository.update(account.id, {
          [parsed.kind]: parsed.value,
        });
        if (!updated) throw new NotFoundError("Account not found");
        return accountProfileSchema.parse(updated);
      },
    };
  });
