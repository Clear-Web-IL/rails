import type { ListWorkers } from "../../../application/use-cases/catalog/list-workers.use-case";

export const listWorkersController = (list: ListWorkers) => async () => ({
  workers: (await list()).map(({ id, name, hours }) => ({ id, name, hours })),
});
