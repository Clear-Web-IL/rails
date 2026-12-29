import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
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
  ) =>
  async (principal: Principal, input: CreateWorker): Promise<Worker> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }

    const account = await accountsRepository.getById(input.accountId);
    if (!account) {
      throw new NotFoundError("Account not found");
    }
    if (
      !account.roles.includes("worker") &&
      !account.roles.includes("administrator")
    ) {
      throw new AuthorizationError("Account cannot be a worker");
    }

    const workers = await workersRepository.list();
    if (workers.some((worker) => worker.accountId === input.accountId)) {
      throw new ConflictError("Account already has a worker profile");
    }

    for (const serviceId of input.serviceIds) {
      if (!(await servicesRepository.getById(serviceId))) {
        throw new NotFoundError("Service not found");
      }
    }

    return workersRepository.create(input);
  };
