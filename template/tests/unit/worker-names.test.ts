import { expect, it } from "vitest";
import {
  localizedWorkerName,
  namedWorker,
} from "@/src/modules/worker-management/entities/hours";
import { MemoryWorkers } from "@/src/modules/worker-management/infrastructure/memory-worker.repository";
import { updateWorker } from "@/src/modules/worker-management/application/use-cases/update-worker.use-case";
import { InvalidBooking } from "@/src/core/errors";
import { admin, hoursForNoa } from "../fakes";

it("stores a worker name for each language and falls back to the default name", () => {
  const noa = namedWorker("noa", "Noa", hoursForNoa, { he: "נועה" });
  expect(noa.id).toBe("noa");
  expect(noa.name).toBe("Noa");
  expect(noa.names).toEqual({ en: "Noa", he: "נועה" });
  expect(localizedWorkerName(noa, "en")).toBe("Noa");
  expect(localizedWorkerName(noa, "he")).toBe("נועה");

  const missing = namedWorker("noa", "Noa", hoursForNoa);
  expect(localizedWorkerName(missing, "he")).toBe("Noa");
  expect(() => namedWorker("noa", "", hoursForNoa)).toThrow(RangeError);
});

it("keeps the worker identifier and hours when a language name changes", async () => {
  const catalog = new MemoryWorkers();
  expect(await catalog.getWorker("noa")).toMatchObject({
    id: "noa",
    name: "Noa",
    names: { en: "Noa", he: "נועה" },
  });

  const updated = await updateWorker(catalog)(admin, "noa", {
    names: { he: "נעה" },
  });
  expect(updated).toMatchObject({
    id: "noa",
    name: "Noa",
    names: { en: "Noa", he: "נעה" },
  });
  expect(updated.hours.length).toBeGreaterThan(0);
  const before = await catalog.getWorker("noa");
  expect(updated.hours).toEqual(before?.hours);

  await expect(
    updateWorker(catalog)(admin, "noa", { names: { en: "" } }),
  ).rejects.toThrow(InvalidBooking);
  expect(await catalog.getWorker("noa")).toMatchObject({
    name: "Noa",
    names: { he: "נעה" },
  });

  await catalog.updateWorker("noa", {
    names: { en: "Noa", he: "נועה" },
  });
});
