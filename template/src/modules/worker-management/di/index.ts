import { createModule } from "@evyweb/ioctopus";
import { listWorkers } from "../application/use-cases/list-workers.use-case";
import { replaceWorkerHours } from "../application/use-cases/replace-worker-hours.use-case";
import { listWorkersController } from "../interface-adapters/list-workers.controller";
import { replaceWorkerHoursController } from "../interface-adapters/replace-worker-hours.controller";
import type { AssignmentRepository } from "../application/repositories/assignment.repository.interface";
import type { WorkerRepository } from "../application/repositories/worker.repository.interface";

export type WorkerRegistry = {
  workers: WorkerRepository;
  assignments: AssignmentRepository;
  listWorkers: ReturnType<typeof listWorkers>;
  replaceWorkerHours: ReturnType<typeof replaceWorkerHours>;
  listWorkersController: ReturnType<typeof listWorkersController>;
  replaceWorkerHoursController: ReturnType<typeof replaceWorkerHoursController>;
};

export function workerManagementModule(
  workers: WorkerRepository,
  assignments: AssignmentRepository,
) {
  const module = createModule<WorkerRegistry>();
  module.bind("workers").toValue(workers);
  module.bind("assignments").toValue(assignments);
  module.bind("listWorkers").toHigherOrderFunction(listWorkers, ["workers"]);
  module
    .bind("replaceWorkerHours")
    .toHigherOrderFunction(replaceWorkerHours, ["workers"]);
  module
    .bind("listWorkersController")
    .toHigherOrderFunction(listWorkersController, ["listWorkers"]);
  module
    .bind("replaceWorkerHoursController")
    .toHigherOrderFunction(replaceWorkerHoursController, ["replaceWorkerHours"]);
  return module;
}
