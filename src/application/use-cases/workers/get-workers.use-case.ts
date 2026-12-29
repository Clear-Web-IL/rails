import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { Worker } from "@/src/entities/models/worker";

export type IGetWorkersUseCase = ReturnType<typeof getWorkersUseCase>;

export const getWorkersUseCase =
  (workersRepository: IWorkersRepository) => async (): Promise<Worker[]> => {
    return (await workersRepository.list()).filter(
      (worker) => worker.hours.length > 0,
    );
  };
