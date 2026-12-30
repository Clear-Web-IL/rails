import { expect, it } from "vitest";
import { getServicesUseCase } from "@/src/application/use-cases/services/get-services.use-case";
import { ServicesRepositoryMock } from "@/src/infrastructure/repositories/services.repository.mock";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";

it("lists seeded services with the business time zone", async () => {
  const catalog = await getServicesUseCase(
    new ServicesRepositoryMock(),
    new SettingsRepositoryMock(),
  )();

  expect(catalog.timeZone).toBe("Asia/Jerusalem");
  expect(catalog.services.map((service) => service.id)).toEqual(["cut", "style"]);
  expect(catalog.services[0]?.durationMinutes).toBe(30);
});
