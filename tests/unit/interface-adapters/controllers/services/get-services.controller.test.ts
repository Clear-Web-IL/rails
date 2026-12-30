import { expect, it } from "vitest";
import { getServicesUseCase } from "@/src/application/use-cases/services/get-services.use-case";
import { ServicesRepositoryMock } from "@/src/infrastructure/repositories/services.repository.mock";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";
import { getServicesController } from "@/src/interface-adapters/controllers/services/get-services.controller";

it("presents the public service catalog", async () => {
  const controller = getServicesController(
    getServicesUseCase(
      new ServicesRepositoryMock(),
      new SettingsRepositoryMock(),
    ),
  );
  const catalog = await controller();

  expect(catalog.timeZone).toBe("Asia/Jerusalem");
  expect(catalog.services).toHaveLength(2);
  expect(catalog.services[0]).toMatchObject({
    id: "cut",
    durationMinutes: 30,
  });
});
