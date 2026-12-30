import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpConsumer } from "@/src/application/services/otp-consumer.service.interface";
import { AuthorizationError, ConflictError } from "@/src/entities/errors/common";
import {
  createGuestAccountSchema,
  identifierFromContact,
  type CreateGuestAccount,
} from "@/src/entities/models/account";
import { principalFromAccount, type Principal } from "@/src/entities/models/principal";
import { SESSION_TTL_MS, type Session } from "@/src/entities/models/session";

export type ICreateGuestUseCase = ReturnType<typeof createGuestUseCase>;

export type CreateGuestInput = CreateGuestAccount & { code: string };

export const createGuestUseCase =
  (
    accountsRepository: IAccountsRepository,
    sessionsRepository: ISessionsRepository,
    workersRepository: IWorkersRepository,
    settingsRepository: ISettingsRepository,
    otpConsumer: IOtpConsumer,
    clockService: IClockService,
  ) =>
  async (
    input: CreateGuestInput,
  ): Promise<{ principal: Principal; session: Session }> => otpConsumer.run(async () => {
    const parsed = createGuestAccountSchema.parse(input);
    const identifier = identifierFromContact(parsed);
    const existing =
      identifier.kind === "email"
        ? await accountsRepository.getByEmail(identifier.value)
        : await accountsRepository.getByPhone(identifier.value);
    if (existing && !existing.guest) {
      throw new ConflictError("This identifier belongs to a registered account");
    }
    if (!existing && !(await settingsRepository.get()).guestBookingEnabled) {
      throw new AuthorizationError("Guest booking is disabled");
    }

    return {
      ...identifier,
      purpose: "guest",
      code: input.code,
      now: clockService.now(),
      execute: async () => {
        const account = existing ?? await accountsRepository.create({
          email: parsed.email,
          phone: parsed.phone,
          displayName: parsed.displayName,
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
        return { principal: principalFromAccount(account, workers), session };
      },
    };
  });
