import { createModule } from "@evyweb/ioctopus";
import { listWorkers } from "@/src/modules/worker-management/application/use-cases/list-workers.use-case";
import { replaceWorkerHours } from "@/src/modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import { updateWorker } from "@/src/modules/worker-management/application/use-cases/update-worker.use-case";
import { listWorkersController } from "@/src/modules/worker-management/interface-adapters/list-workers.controller";
import { replaceWorkerHoursController } from "@/src/modules/worker-management/interface-adapters/replace-worker-hours.controller";
import { updateWorkerController } from "@/src/modules/worker-management/interface-adapters/update-worker.controller";
import type { AssignmentRepository } from "@/src/modules/worker-management/application/repositories/assignment.repository.interface";
import type { WorkerRepository } from "@/src/modules/worker-management/application/repositories/worker.repository.interface";

export type WorkerRegistry = {
  workers: WorkerRepository;
  assignments: AssignmentRepository;
  listWorkers: ReturnType<typeof listWorkers>;
  replaceWorkerHours: ReturnType<typeof replaceWorkerHours>;
  updateWorker: ReturnType<typeof updateWorker>;
  listWorkersController: ReturnType<typeof listWorkersController>;
  replaceWorkerHoursController: ReturnType<typeof replaceWorkerHoursController>;
  updateWorkerController: ReturnType<typeof updateWorkerController>;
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
  module.bind("updateWorker").toHigherOrderFunction(updateWorker, ["workers"]);
  module
    .bind("listWorkersController")
    .toHigherOrderFunction(listWorkersController, ["listWorkers"]);
  module
    .bind("replaceWorkerHoursController")
    .toHigherOrderFunction(replaceWorkerHoursController, ["replaceWorkerHours"]);
  module
    .bind("updateWorkerController")
    .toHigherOrderFunction(updateWorkerController, ["updateWorker"]);
  return module;
}
