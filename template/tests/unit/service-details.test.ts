import { expect, it } from "vitest";
import { namedService } from "@/src/modules/service-management/entities/service";
import { MemoryServices } from "@/src/modules/service-management/infrastructure/memory-service.repository";
import { updateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import { createService } from "@/src/modules/service-management/application/use-cases/create-service.use-case";
import { InvalidBooking } from "@/src/core/errors";
import { admin } from "../fakes";

it("stores a service price and optional image and description", () => {
  const service = namedService("cut", "Cut", 30, { he: "תספורת" }, {
    price: 80,
    image: "https://example.test/cut.png",
    description: "Classic haircut.",
  });
  expect(service).toMatchObject({
    price: 80,
    image: "https://example.test/cut.png",
    description: "Classic haircut.",
  });
  expect(namedService("style", "Cut and style", 45)).toMatchObject({
    price: 0,
    image: "",
    description: "",
  });
  expect(() =>
    namedService("cut", "Cut", 30, undefined, { price: -1 }),
  ).toThrow(RangeError);
  expect(() =>
    namedService("cut", "Cut", 30, undefined, {
      image: "javascript:alert(1)",
    }),
  ).toThrow(RangeError);
});

it("lets an administrator update service details and rejects an invalid price", async () => {
  const catalog = new MemoryServices();
  const created = await createService(catalog)(admin, {
    names: { en: "Beard", he: "זקן" },
    durationMinutes: 20,
    price: 40.5,
    description: "Beard trim.",
  });
  expect(created).toMatchObject({
    name: "Beard",
    price: 40.5,
    description: "Beard trim.",
    image: "",
  });

  const updated = await updateService(catalog)(admin, "cut", {
    price: 90,
    image: "https://example.test/cut.webp",
    description: "Includes wash.",
  });
  expect(updated).toMatchObject({
    id: "cut",
    name: "Cut",
    durationMinutes: 30,
    price: 90,
    image: "https://example.test/cut.webp",
    description: "Includes wash.",
  });

  await expect(
    updateService(catalog)(admin, "cut", { price: -5 }),
  ).rejects.toThrow(InvalidBooking);
  expect(await catalog.getService("cut")).toMatchObject({
    price: 90,
    description: "Includes wash.",
  });

  await catalog.updateService("cut", { price: 0, image: "", description: "" });
  await catalog.deleteService(created.id);
});
