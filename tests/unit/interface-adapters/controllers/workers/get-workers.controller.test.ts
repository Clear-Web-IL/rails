import { expect, it } from "vitest";
import { getWorkersUseCase } from "@/src/application/use-cases/workers/get-workers.use-case";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";
import { getWorkersController } from "@/src/interface-adapters/controllers/workers/get-workers.controller";

it("presents the public worker catalog", async () => {
  const controller = getWorkersController(
    getWorkersUseCase(new WorkersRepositoryMock()),
  );
  const catalog = await controller();

  expect(catalog.workers.map((worker) => worker.id)).toEqual(["noa", "omar"]);
});
