import { expect, it, vi } from "vitest";
import { replaceWorkerHours } from "@/src/modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import { updateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import { Forbidden, InvalidBooking } from "@/src/core/errors";
import { admin, dana, noaStaff, services, workers } from "../fakes";

it("lets only an administrator change catalog settings", async () => {
  const update = vi.fn(async () => ({
    id: "cut",
    name: "Haircut",
    names: { en: "Haircut", he: "תספורת" },
    durationMinutes: 40,
  }));
  const replace = vi.fn(async () => ({
    id: "noa",
    name: "Noa",
    names: { en: "Noa", he: "נועה" },
    hours: [{ weekday: 2 as const, startMinute: 600, endMinute: 960 }],
  }));
  await expect(
    updateService(services({ updateService: update }))(dana, "cut", {
      name: "Haircut",
    }),
  ).rejects.toThrow(Forbidden);
  await expect(
    replaceWorkerHours(workers({ replaceWorkerHours: replace }))(noaStaff, "noa", [
      { weekday: 2, startMinute: 600, endMinute: 960 },
    ]),
  ).rejects.toThrow(Forbidden);
  expect(update).not.toHaveBeenCalled();
  expect(replace).not.toHaveBeenCalled();
  expect(
    await updateService(services({ updateService: update }))(admin, "cut", {
      name: "Haircut",
      durationMinutes: 40,
    }),
  ).toMatchObject({ name: "Haircut" });
  await expect(
    updateService(services())(admin, "cut", { durationMinutes: 0 }),
  ).rejects.toThrow(InvalidBooking);
});
