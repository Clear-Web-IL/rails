import { expect, it, vi } from "vitest";

import {
  getAvailabilityUseCase,
  type IGetAvailabilityUseCase,
} from "@/src/application/use-cases/appointments/get-availability.use-case";
import {
  BookingRuleError,
  InputParseError,
  NotFoundError,
} from "@/src/entities/errors/common";
import { defaultSettings } from "@/src/entities/models/settings";
import { AppointmentsRepositoryMock } from "@/src/infrastructure/repositories/appointments.repository.mock";
import { ServicesRepositoryMock } from "@/src/infrastructure/repositories/services.repository.mock";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";
import { seededWorkers } from "@/src/infrastructure/seed/catalog.seed";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";
import { getAvailabilityController } from "@/src/interface-adapters/controllers/appointments/get-availability.controller";

const query = { serviceId: "cut", date: "2027-01-05" };

function controllerFor(workerMode: "single" | "multiple" = "multiple") {
  return getAvailabilityController(
    getAvailabilityUseCase(
      new WorkersRepositoryMock(
        workerMode === "single" ? seededWorkers.slice(0, 1) : seededWorkers,
      ),
      new ServicesRepositoryMock(),
      new AppointmentsRepositoryMock(),
      new SettingsRepositoryMock({ ...defaultSettings, workerMode }),
      new ClockServiceMock(Date.parse("2027-01-04T06:00:00Z")),
    ),
  );
}

it.each([
  { input: { ...query, date: "2027-02-29" } },
  { input: { ...query, date: "2027-1-05" } },
  { input: { ...query, serviceId: "" } },
  { input: { ...query, workerId: "" } },
  { input: { date: query.date } },
  { input: null },
])("rejects malformed availability input: $input", async ({ input }) => {
  const useCase = vi.fn<IGetAvailabilityUseCase>();
  const controller = getAvailabilityController(useCase);

  await expect(controller(input)).rejects.toBeInstanceOf(InputParseError);
  expect(useCase).not.toHaveBeenCalled();
});

it("returns an empty slots array when the worker is off", async () => {
  await expect(
    controllerFor()({ ...query, date: "2027-01-04", workerId: "noa" }),
  ).resolves.toStrictEqual({ slots: [] });
});

it.each([
  { input: { ...query, serviceId: "unknown", workerId: "noa" } },
  { input: { ...query, workerId: "unknown" } },
])("preserves not-found errors for $input", async ({ input }) => {
  await expect(controllerFor()(input)).rejects.toBeInstanceOf(NotFoundError);
});

it("uses the only worker when no worker is supplied in single mode", async () => {
  const result = await controllerFor("single")(query);

  expect(result.slots[0]).toStrictEqual({
    start: Date.parse("2027-01-05T07:00:00Z"),
    end: Date.parse("2027-01-05T07:30:00Z"),
  });
});

it("requires and uses the selected worker in multiple mode", async () => {
  const controller = controllerFor();
  await expect(controller(query)).rejects.toBeInstanceOf(BookingRuleError);

  const result = await controller({ ...query, workerId: "omar" });
  expect(result.slots[0]).toStrictEqual({
    start: Date.parse("2027-01-05T09:00:00Z"),
    end: Date.parse("2027-01-05T09:30:00Z"),
  });
});
