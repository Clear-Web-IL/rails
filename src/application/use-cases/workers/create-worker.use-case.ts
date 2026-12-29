import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import {
  AuthorizationError,
  BookingRuleError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import { canBeWorker } from "@/src/entities/models/account";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";
import type { CreateWorker, Worker } from "@/src/entities/models/worker";

export type ICreateWorkerUseCase = ReturnType<typeof createWorkerUseCase>;

export const createWorkerUseCase =
  (
    workersRepository: IWorkersRepository,
    accountsRepository: IAccountsRepository,
    servicesRepository: IServicesRepository,
    settingsRepository: ISettingsRepository,
  ) =>
  async (principal: Principal, input: CreateWorker): Promise<Worker> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }

    const account = await accountsRepository.getById(input.accountId);
    if (!account) {
      throw new NotFoundError("Account not found");
    }
    if (!canBeWorker(account)) {
      throw new AuthorizationError("Account cannot be a worker");
    }

    const workers = await workersRepository.list();
    if (workers.some((worker) => worker.accountId === input.accountId)) {
      throw new ConflictError("Account already has a worker profile");
    }
    const settings = await settingsRepository.get();
    if (settings.workerMode === "single" && workers.length > 0) {
      throw new BookingRuleError("Single worker mode needs one worker");
    }

    for (const serviceId of input.serviceIds) {
      if (!(await servicesRepository.getById(serviceId))) {
        throw new NotFoundError("Service not found");
      }
    }

    return workersRepository.create(input);
  };
