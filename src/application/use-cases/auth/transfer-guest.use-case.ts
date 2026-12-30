import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpConsumer } from "@/src/application/services/otp-consumer.service.interface";
import { AuthorizationError, ConflictError, NotFoundError } from "@/src/entities/errors/common";
import { isCustomerOnly } from "@/src/entities/models/account";
import {
  normalizeIdentifier,
  type IdentifierKind,
} from "@/src/entities/models/otp-challenge";
import type { Principal } from "@/src/entities/models/principal";

export type ITransferGuestUseCase = ReturnType<typeof transferGuestUseCase>;

export const transferGuestUseCase =
  (
    accountsRepository: IAccountsRepository,
    appointmentsRepository: IAppointmentsRepository,
    sessionsRepository: ISessionsRepository,
    workersRepository: IWorkersRepository,
    otpConsumer: IOtpConsumer,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    kind: IdentifierKind,
    value: string,
    code: string,
  ): Promise<number> => otpConsumer.run(async () => {
    const account = await accountsRepository.getById(principal.id);
    if (!account || !account.guest) {
      throw new AuthorizationError("Only guests can transfer appointments");
    }
    if (
      !isCustomerOnly(account.roles) ||
      (await workersRepository.list()).some((worker) => worker.accountId === account.id)
    ) {
      throw new ConflictError("Guest account has staff associations");
    }

    const identifier = normalizeIdentifier(kind, value);
    const destination =
      kind === "email"
        ? await accountsRepository.getByEmail(identifier)
        : await accountsRepository.getByPhone(identifier);
    if (!destination || destination.guest) {
      throw new NotFoundError("Destination account not found");
    }

    return {
      kind,
      value: identifier,
      purpose: "transfer",
      code,
      now: clockService.now(),
      execute: async () => {
        const appointments = await appointmentsRepository.listByOwnerId(account.id);
        for (const appointment of appointments) {
          const moved = await appointmentsRepository.update(appointment.id, {
            ownerId: destination.id,
          });
          if (!moved) throw new ConflictError("Guest appointments changed");
        }
        await sessionsRepository.deleteByAccountId(account.id);
        if (!(await accountsRepository.delete(account.id))) {
          throw new ConflictError("The guest account changed");
        }
        return appointments.length;
      },
    };
  });
