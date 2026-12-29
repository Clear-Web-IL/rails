import { expect, it } from "vitest";
import { getWorkersUseCase } from "@/src/application/use-cases/workers/get-workers.use-case";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";

it("lists seeded workers with weekly hours", async () => {
  const workers = await getWorkersUseCase(new WorkersRepositoryMock())();

  expect(workers.map((worker) => worker.id)).toEqual(["noa", "omar"]);
  expect(workers[0]?.hours[0]).toEqual({
    weekday: 2,
    startMinute: 540,
    endMinute: 1020,
  });
});
