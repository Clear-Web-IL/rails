import { expect, it } from "vitest";
import { namedWorker } from "@/src/modules/worker-management/entities/hours";
import { MemoryWorkers } from "@/src/modules/worker-management/infrastructure/memory-worker.repository";
import { updateWorker } from "@/src/modules/worker-management/application/use-cases/update-worker.use-case";
import { createWorker } from "@/src/modules/worker-management/application/use-cases/create-worker.use-case";
import { InvalidBooking } from "@/src/core/errors";
import { admin, hoursForNoa } from "../fakes";

it("stores optional worker phone, image and bio", () => {
  const worker = namedWorker("noa", "Noa", hoursForNoa, { he: "נועה" }, {
    phone: "050-1111111",
    image: "https://example.test/noa.png",
    bio: "Cuts and styling.",
  });
  expect(worker).toMatchObject({
    phone: "050-1111111",
    image: "https://example.test/noa.png",
    bio: "Cuts and styling.",
  });
  expect(namedWorker("omar", "Omar", hoursForNoa)).toMatchObject({
    phone: "",
    image: "",
    bio: "",
  });
  expect(() =>
    namedWorker("noa", "Noa", hoursForNoa, undefined, { phone: "call me" }),
  ).toThrow(RangeError);
  expect(() =>
    namedWorker("noa", "Noa", hoursForNoa, undefined, {
      image: "javascript:alert(1)",
    }),
  ).toThrow(RangeError);
});

it("lets an administrator update worker profile fields and rejects an invalid phone", async () => {
  const catalog = new MemoryWorkers();
  const created = await createWorker(catalog)(admin, {
    names: { en: "Leah", he: "לאה" },
    phone: "050-2222222",
    bio: "New stylist.",
  });
  expect(created).toMatchObject({
    name: "Leah",
    phone: "050-2222222",
    bio: "New stylist.",
    image: "",
  });

  const updated = await updateWorker(catalog)(admin, "noa", {
    phone: "050-3333333",
    image: "https://example.test/noa.webp",
    bio: "Senior barber.",
  });
  expect(updated).toMatchObject({
    id: "noa",
    name: "Noa",
    phone: "050-3333333",
    image: "https://example.test/noa.webp",
    bio: "Senior barber.",
  });

  await expect(
    updateWorker(catalog)(admin, "noa", { phone: "not a phone" }),
  ).rejects.toThrow(InvalidBooking);
  expect(await catalog.getWorker("noa")).toMatchObject({
    phone: "050-3333333",
    bio: "Senior barber.",
  });

  await catalog.updateWorker("noa", { phone: "", image: "", bio: "" });
  await catalog.deleteWorker(created.id);
});
