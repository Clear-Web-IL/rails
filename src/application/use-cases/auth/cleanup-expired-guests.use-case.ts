import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import { AuthorizationError } from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";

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
    clockService: IClockService,
  ) =>
  async (principal: Principal): Promise<number> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }

    const settings = await settingsRepository.get();
    const cutoff =
      clockService.now() - settings.guestRetentionDays * DAY_MS;
    const accounts = await accountsRepository.list();
    let removed = 0;

    for (const account of accounts) {
      if (!account.guest || account.createdAt > cutoff) {
        continue;
      }
      const appointments = await appointmentsRepository.listByOwnerId(
        account.id,
      );
      for (const appointment of appointments) {
        await appointmentsRepository.delete(appointment.id);
      }
      await sessionsRepository.deleteByAccountId(account.id);
      await accountsRepository.delete(account.id);
      removed += 1;
    }

    return removed;
  };
