import type { ListWorkers } from "@/src/modules/worker-management/application/use-cases/list-workers.use-case";

export const listWorkersController = (list: ListWorkers) => async () => ({
  workers: (await list()).map(({ id, name, names, hours, phone, image, bio }) => ({
    id,
    name,
    names,
    hours,
    phone,
    image,
    bio,
  })),
});
