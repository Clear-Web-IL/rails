import { expect, it } from "vitest";
import { ServicesRepository } from "@/src/infrastructure/repositories/services.repository";

it("lists seeded services sorted by id", async () => {
  const services = await new ServicesRepository().list();

  expect(services.map((service) => service.id)).toEqual(["cut", "style"]);
  expect(await new ServicesRepository().getById("cut")).toMatchObject({
    durationMinutes: 30,
  });
  expect(await new ServicesRepository().getById("missing")).toBeNull();
});

it("creates, updates, and deletes a service", async () => {
  const repository = new ServicesRepository();
  const created = await repository.create({
    names: { en: "Color", he: "צבע" },
    durationMinutes: 60,
    price: 200,
    image: "",
    description: "",
  });

  expect(created.id).toBeTruthy();
  expect(await repository.getById(created.id)).toEqual(created);

  const updated = await repository.update(created.id, { price: 220 });
  expect(updated?.price).toBe(220);
  expect(await repository.update("missing", { price: 1 })).toBeNull();

  expect(await repository.delete(created.id)).toBe(true);
  expect(await repository.getById(created.id)).toBeNull();
  expect(await repository.delete("missing")).toBe(false);
});
