import { expect, it } from "vitest";
import { getHealthUseCase } from "@/src/application/use-cases/health/get-health.use-case";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";
import { getHealthController } from "@/src/interface-adapters/controllers/health/get-health.controller";

it("presents the health use case result", async () => {
  const controller = getHealthController(
    getHealthUseCase(new ClockServiceMock()),
  );

  await expect(controller()).resolves.toEqual({
    status: "ok",
    checkedAt: "2027-01-05T10:00:00.000Z",
  });
});
