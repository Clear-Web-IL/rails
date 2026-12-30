import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import {
  AuthorizationError,
  BookingRuleError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";

export type IDeleteWorkerUseCase = ReturnType<typeof deleteWorkerUseCase>;

export const deleteWorkerUseCase =
  (
    workersRepository: IWorkersRepository,
    appointmentsRepository: IAppointmentsRepository,
    settingsRepository: ISettingsRepository,
  ) =>
  async (principal: Principal, id: string): Promise<void> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    const worker = await workersRepository.getById(id);
    if (!worker) {
      throw new NotFoundError("Worker not found");
    }
    const appointments = await appointmentsRepository.listByWorkerId(id);
    if (appointments.length > 0) {
      throw new ConflictError("Worker still has appointments");
    }
    const settings = await settingsRepository.get();
    if (
      settings.workerMode === "single" &&
      (await workersRepository.list()).length === 1
    ) {
      throw new BookingRuleError("Single worker mode needs one worker");
    }

    const deleted = await workersRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError("Worker not found");
    }
  };
