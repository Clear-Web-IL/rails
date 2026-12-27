import { expect, it, vi } from "vitest";
import { createService } from "@/src/modules/service-management/application/use-cases/create-service.use-case";
import { deleteService } from "@/src/modules/service-management/application/use-cases/delete-service.use-case";
import { createWorker } from "@/src/modules/worker-management/application/use-cases/create-worker.use-case";
import { deleteWorker } from "@/src/modules/worker-management/application/use-cases/delete-worker.use-case";
import { ChangeRejected, Forbidden, InvalidBooking, UnknownCatalog } from "@/src/core/errors";
import { admin, dana, noaStaff, services, workers } from "../fakes";

it("lets only an administrator add or remove catalog items", async () => {
  const create = vi.fn(async (service) => service);
  const remove = vi.fn(async () => true);
  await expect(
    createService(services({ createService: create }))(dana, {
      names: { en: "Beard", he: "זקן" },
      durationMinutes: 20,
    }),
  ).rejects.toThrow(Forbidden);
  await expect(
    deleteService(services({ deleteService: remove }), {
      serviceInUse: async () => false,
    })(noaStaff, "cut"),
  ).rejects.toThrow(Forbidden);
  expect(create).not.toHaveBeenCalled();
  expect(remove).not.toHaveBeenCalled();
});

it("creates a named service and rejects an invalid duration", async () => {
  const created = await createService(services())(admin, {
    names: { en: "Beard", he: "זקן" },
    durationMinutes: 20,
  });
  expect(created).toMatchObject({
    name: "Beard",
    names: { en: "Beard", he: "זקן" },
    durationMinutes: 20,
  });
  expect(created.id).toBeTruthy();
  await expect(
    createService(services())(admin, {
      names: { en: "Beard" },
      durationMinutes: 0,
    }),
  ).rejects.toThrow(InvalidBooking);
});

it("refuses to delete a service that still has appointments", async () => {
  const remove = vi.fn(async () => true);
  await expect(
    deleteService(services({ deleteService: remove }), {
      serviceInUse: async () => true,
    })(admin, "cut"),
  ).rejects.toThrow(ChangeRejected);
  expect(remove).not.toHaveBeenCalled();
  await expect(
    deleteService(services(), { serviceInUse: async () => false })(admin, "missing"),
  ).rejects.toThrow(UnknownCatalog);
});

it("creates a worker with no hours and refuses to delete a worker in use", async () => {
  const created = await createWorker(workers())(admin, {
    names: { en: "Leah", he: "לאה" },
  });
  expect(created).toMatchObject({
    name: "Leah",
    names: { en: "Leah", he: "לאה" },
    hours: [],
  });
  const remove = vi.fn(async () => true);
  await expect(
    deleteWorker(
      workers({ deleteWorker: remove }),
      {
        forIdentity: async () => [],
        assign: async () => undefined,
        removeWorker: async () => undefined,
      },
      { workerInUse: async () => true },
    )(admin, "noa"),
  ).rejects.toThrow(ChangeRejected);
  expect(remove).not.toHaveBeenCalled();
});
