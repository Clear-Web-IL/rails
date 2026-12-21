import { expect, it, vi } from "vitest";
import { replaceWorkerHours } from "../../src/application/use-cases/catalog/replace-worker-hours.use-case";
import { updateService } from "../../src/application/use-cases/catalog/update-service.use-case";
import {
  Forbidden,
  InvalidBooking,
} from "../../src/entities/errors/appointment";
import { admin, catalog, dana, noaStaff } from "../fakes";

it("lets only an administrator change catalog settings", async () => {
  const update = vi.fn(async () => ({
    id: "cut",
    name: "Haircut",
    durationMinutes: 40,
  }));
  const replace = vi.fn(async () => ({
    id: "noa",
    name: "Noa",
    hours: [{ weekday: 2 as const, startMinute: 600, endMinute: 960 }],
  }));
  await expect(
    updateService(catalog({ updateService: update }))(dana, "cut", {
      name: "Haircut",
    }),
  ).rejects.toThrow(Forbidden);
  await expect(
    replaceWorkerHours(catalog({ replaceWorkerHours: replace }))(noaStaff, "noa", [
      { weekday: 2, startMinute: 600, endMinute: 960 },
    ]),
  ).rejects.toThrow(Forbidden);
  expect(update).not.toHaveBeenCalled();
  expect(replace).not.toHaveBeenCalled();
  expect(
    await updateService(catalog({ updateService: update }))(admin, "cut", {
      name: "Haircut",
      durationMinutes: 40,
    }),
  ).toMatchObject({ name: "Haircut" });
  await expect(
    updateService(catalog())(admin, "cut", { durationMinutes: 0 }),
  ).rejects.toThrow(InvalidBooking);
});
