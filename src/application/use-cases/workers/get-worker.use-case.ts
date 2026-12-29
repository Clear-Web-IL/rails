import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import { NotFoundError } from "@/src/entities/errors/common";
import type { Worker } from "@/src/entities/models/worker";

export type IGetWorkerUseCase = ReturnType<typeof getWorkerUseCase>;

export const getWorkerUseCase =
  (workersRepository: IWorkersRepository) =>
  async (id: string): Promise<Worker> => {
    const worker = await workersRepository.getById(id);
    if (!worker) {
      throw new NotFoundError("Worker not found");
    }
    return worker;
  };
