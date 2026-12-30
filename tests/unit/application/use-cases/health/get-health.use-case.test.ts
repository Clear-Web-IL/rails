import { expect, it } from "vitest";
import { getHealthUseCase } from "@/src/application/use-cases/health/get-health.use-case";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";

it("returns an ok health model using the injected clock", async () => {
  const health = await getHealthUseCase(new ClockServiceMock())();

  expect(health).toEqual({
    status: "ok",
    checkedAt: "2027-01-05T10:00:00.000Z",
  });
});
