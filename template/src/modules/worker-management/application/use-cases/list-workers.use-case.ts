import type { WorkerRepository } from "../repositories/worker.repository.interface";
import {
  defaultSettings,
  type BusinessConfig,
} from "../../../../core/config";

export const listWorkers =
  (workers: WorkerRepository, config?: BusinessConfig) => async () => {
    const listed = [...(await workers.listWorkers())].sort((a, b) =>
      a.id.localeCompare(b.id),
    );
    const settings = config ? await config.settings() : defaultSettings;
    return settings.workerMode === "single" ? listed.slice(0, 1) : listed;
  };

export type ListWorkers = ReturnType<typeof listWorkers>;
