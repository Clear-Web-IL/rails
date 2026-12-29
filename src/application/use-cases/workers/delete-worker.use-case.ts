import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import {
  AuthorizationError,
  NotFoundError,
} from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";

export type IDeleteWorkerUseCase = ReturnType<typeof deleteWorkerUseCase>;

export const deleteWorkerUseCase =
  (workersRepository: IWorkersRepository) =>
  async (principal: Principal, id: string): Promise<void> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    const deleted = await workersRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError("Worker not found");
    }
  };
