import { createModule } from "@evyweb/ioctopus";
import { createWorker } from "@/src/modules/worker-management/application/use-cases/create-worker.use-case";
import { deleteWorker } from "@/src/modules/worker-management/application/use-cases/delete-worker.use-case";
import { listWorkers } from "@/src/modules/worker-management/application/use-cases/list-workers.use-case";
import { replaceWorkerHours } from "@/src/modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import { updateWorker } from "@/src/modules/worker-management/application/use-cases/update-worker.use-case";
import { createWorkerController } from "@/src/modules/worker-management/interface-adapters/create-worker.controller";
import { deleteWorkerController } from "@/src/modules/worker-management/interface-adapters/delete-worker.controller";
import { listWorkersController } from "@/src/modules/worker-management/interface-adapters/list-workers.controller";
import { replaceWorkerHoursController } from "@/src/modules/worker-management/interface-adapters/replace-worker-hours.controller";
import { updateWorkerController } from "@/src/modules/worker-management/interface-adapters/update-worker.controller";
import type { AssignmentRepository } from "@/src/modules/worker-management/application/repositories/assignment.repository.interface";
import type {
  WorkerRepository,
  WorkerUsage,
} from "@/src/modules/worker-management/application/repositories/worker.repository.interface";

export type WorkerRegistry = {
  workers: WorkerRepository;
  assignments: AssignmentRepository;
  workerUsage: WorkerUsage;
  listWorkers: ReturnType<typeof listWorkers>;
  createWorker: ReturnType<typeof createWorker>;
  replaceWorkerHours: ReturnType<typeof replaceWorkerHours>;
  updateWorker: ReturnType<typeof updateWorker>;
  deleteWorker: ReturnType<typeof deleteWorker>;
  listWorkersController: ReturnType<typeof listWorkersController>;
  createWorkerController: ReturnType<typeof createWorkerController>;
  replaceWorkerHoursController: ReturnType<typeof replaceWorkerHoursController>;
  updateWorkerController: ReturnType<typeof updateWorkerController>;
  deleteWorkerController: ReturnType<typeof deleteWorkerController>;
};

export function workerManagementModule(
  workers: WorkerRepository,
  assignments: AssignmentRepository,
  workerUsage: WorkerUsage = { workerInUse: async () => false },
) {
  const module = createModule<WorkerRegistry>();
  module.bind("workers").toValue(workers);
  module.bind("assignments").toValue(assignments);
  module.bind("workerUsage").toValue(workerUsage);
  module.bind("listWorkers").toHigherOrderFunction(listWorkers, ["workers"]);
  module.bind("createWorker").toHigherOrderFunction(createWorker, ["workers"]);
  module
    .bind("replaceWorkerHours")
    .toHigherOrderFunction(replaceWorkerHours, ["workers"]);
  module.bind("updateWorker").toHigherOrderFunction(updateWorker, ["workers"]);
  module
    .bind("deleteWorker")
    .toHigherOrderFunction(deleteWorker, ["workers", "assignments", "workerUsage"]);
  module
    .bind("listWorkersController")
    .toHigherOrderFunction(listWorkersController, ["listWorkers"]);
  module
    .bind("createWorkerController")
    .toHigherOrderFunction(createWorkerController, ["createWorker"]);
  module
    .bind("replaceWorkerHoursController")
    .toHigherOrderFunction(replaceWorkerHoursController, ["replaceWorkerHours"]);
  module
    .bind("updateWorkerController")
    .toHigherOrderFunction(updateWorkerController, ["updateWorker"]);
  module
    .bind("deleteWorkerController")
    .toHigherOrderFunction(deleteWorkerController, ["deleteWorker"]);
  return module;
}
