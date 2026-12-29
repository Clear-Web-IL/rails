import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import { canBeWorker } from "@/src/entities/models/account";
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
    appointmentsRepository: IAppointmentsRepository,
    clockService: IClockService,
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
      if (!canBeWorker(account)) {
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

    const serviceIds = update.serviceIds;
    if (serviceIds) {
      for (const serviceId of serviceIds) {
        if (!(await servicesRepository.getById(serviceId))) {
          throw new NotFoundError("Service not found");
        }
      }

      const removedServices = current.serviceIds.filter(
        (serviceId) => !serviceIds.includes(serviceId),
      );
      if (removedServices.length > 0) {
        const appointments = await appointmentsRepository.listByWorkerId(id);
        const now = clockService.now();
        if (
          appointments.some(
            (appointment) =>
              appointment.status === "booked" &&
              appointment.end > now &&
              removedServices.includes(appointment.serviceId),
          )
        ) {
          throw new ConflictError(
            "Booked appointments still use a removed service",
          );
        }
      }
    }

    const worker = await workersRepository.update(id, update);
    if (!worker) {
      throw new NotFoundError("Worker not found");
    }
    return worker;
  };
