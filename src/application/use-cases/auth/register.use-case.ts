import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpConsumer } from "@/src/application/services/otp-consumer.service.interface";
import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";
import { ConflictError } from "@/src/entities/errors/common";
import {
  createAccountSchema,
  identifierFromContact,
  type CreateAccount,
} from "@/src/entities/models/account";
import { principalFromAccount, type Principal } from "@/src/entities/models/principal";
import { SESSION_TTL_MS, type Session } from "@/src/entities/models/session";

export type IRegisterUseCase = ReturnType<typeof registerUseCase>;

export type RegisterInput = CreateAccount & { code: string };

export const registerUseCase =
  (
    accountsRepository: IAccountsRepository,
    sessionsRepository: ISessionsRepository,
    workersRepository: IWorkersRepository,
    otpConsumer: IOtpConsumer,
    passwordHasher: IPasswordHasher,
    clockService: IClockService,
  ) =>
  async (
    input: RegisterInput,
  ): Promise<{ principal: Principal; session: Session }> => otpConsumer.run(async () => {
    const parsed = createAccountSchema.parse(input);
    const identifier = identifierFromContact(parsed);
    const existing =
      identifier.kind === "email"
        ? await accountsRepository.getByEmail(identifier.value)
        : await accountsRepository.getByPhone(identifier.value);
    if (existing && !existing.guest) {
      throw new ConflictError("This identifier already belongs to an account");
    }

    return {
      ...identifier,
      purpose: "register",
      code: input.code,
      now: clockService.now(),
      execute: async () => {
        const passwordHash = await passwordHasher.hash(parsed.password);
        const account = existing
          ? await accountsRepository.convertToRegistered(existing.id, passwordHash)
          : await accountsRepository.create({
              email: parsed.email,
              phone: parsed.phone,
              displayName: parsed.displayName,
              passwordHash,
              guest: false,
              roles: ["customer"],
              createdAt: clockService.now(),
            });
        if (!account) throw new ConflictError("The guest account changed");
        const registered = account.displayName === parsed.displayName
          ? account
          : await accountsRepository.update(account.id, { displayName: parsed.displayName });
        if (!registered) throw new ConflictError("The guest account changed");
        if (existing) await sessionsRepository.deleteByAccountId(existing.id);
        const session = await sessionsRepository.create({
          accountId: registered.id,
          expiresAt: clockService.now() + SESSION_TTL_MS,
        });
        const workers = await workersRepository.list();
        return { principal: principalFromAccount(registered, workers), session };
      },
    };
  });
