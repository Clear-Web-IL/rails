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
import type { UpdateWorker, Worker } from "@/src/entities/models/worker";

export type IUpdateWorkerUseCase = ReturnType<typeof updateWorkerUseCase>;

export const updateWorkerUseCase =
  (
    workersRepository: IWorkersRepository,
    accountsRepository: IAccountsRepository,
    servicesRepository: IServicesRepository,
  ) =>
  async (
    principal: Principal,
    id: string,
    update: UpdateWorker,
  ): Promise<Worker> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }

    const current = await workersRepository.getById(id);
    if (!current) {
      throw new NotFoundError("Worker not found");
    }

    if (update.accountId) {
      const account = await accountsRepository.getById(update.accountId);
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
      if (
        workers.some(
          (worker) =>
            worker.accountId === update.accountId && worker.id !== id,
        )
      ) {
        throw new ConflictError("Account already has a worker profile");
      }
    }

    if (update.serviceIds) {
      for (const serviceId of update.serviceIds) {
        if (!(await servicesRepository.getById(serviceId))) {
          throw new NotFoundError("Service not found");
        }
      }
    }

    const worker = await workersRepository.update(id, update);
    if (!worker) {
      throw new NotFoundError("Worker not found");
    }
    return worker;
  };
