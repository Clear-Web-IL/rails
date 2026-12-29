import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import { AuthorizationError } from "@/src/entities/errors/common";
import { isCustomerOnly } from "@/src/entities/models/account";
import { canAdminister, type Principal } from "@/src/entities/models/principal";

export type ICleanupExpiredGuestsUseCase = ReturnType<
  typeof cleanupExpiredGuestsUseCase
>;

const DAY_MS = 24 * 60 * 60 * 1000;

export const cleanupExpiredGuestsUseCase =
  (
    accountsRepository: IAccountsRepository,
    appointmentsRepository: IAppointmentsRepository,
    sessionsRepository: ISessionsRepository,
    settingsRepository: ISettingsRepository,
    workersRepository: IWorkersRepository,
    clockService: IClockService,
  ) =>
  async (principal: Principal): Promise<number> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }

    const settings = await settingsRepository.get();
    const now = clockService.now();
    const cutoff = now - settings.guestRetentionDays * DAY_MS;
    const accounts = await accountsRepository.list();
    const workerAccountIds = new Set(
      (await workersRepository.list()).map((worker) => worker.accountId),
    );
    let removed = 0;

    for (const account of accounts) {
      if (
        !account.guest ||
        account.createdAt > cutoff ||
        !isCustomerOnly(account.roles) ||
        workerAccountIds.has(account.id)
      ) {
        continue;
      }
      const appointments = await appointmentsRepository.listByOwnerId(
        account.id,
      );
      if (
        appointments.some(
          (appointment) =>
            appointment.status === "booked" && appointment.end > now,
        )
      ) {
        continue;
      }
      for (const appointment of appointments) {
        await appointmentsRepository.delete(appointment.id);
      }
      await sessionsRepository.deleteByAccountId(account.id);
      await accountsRepository.delete(account.id);
      removed += 1;
    }

    return removed;
  };
