import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import {
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";
import type { Hours, Worker } from "@/src/entities/models/worker";

export type IReplaceWorkerHoursUseCase = ReturnType<
  typeof replaceWorkerHoursUseCase
>;

export const replaceWorkerHoursUseCase =
  (workersRepository: IWorkersRepository) =>
  async (
    principal: Principal,
    id: string,
    hours: Hours[],
  ): Promise<Worker> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    const worker = await workersRepository.replaceHours(id, hours);
    if (!worker) {
      throw new NotFoundError("Worker not found");
    }
    return worker;
  };
