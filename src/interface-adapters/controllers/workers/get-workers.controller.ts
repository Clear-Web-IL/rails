import type { IGetWorkersUseCase } from "@/src/application/use-cases/workers/get-workers.use-case";
import type { Worker } from "@/src/entities/models/worker";

export type IGetWorkersController = ReturnType<typeof getWorkersController>;

function present(worker: Worker) {
  return {
    id: worker.id,
    serviceIds: worker.serviceIds,
    names: worker.names,
    hours: worker.hours,
    phone: worker.phone,
    image: worker.image,
    bio: worker.bio,
  };
}

export const getWorkersController =
  (getWorkers: IGetWorkersUseCase) =>
  async (): Promise<{ workers: ReturnType<typeof present>[] }> => {
    const workers = await getWorkers();
    return { workers: workers.map(present) };
  };
