import { expect, it } from "vitest";
import { WorkersRepository } from "@/src/infrastructure/repositories/workers.repository";

it("lists seeded workers with Tuesday to Saturday hours", async () => {
  const workers = await new WorkersRepository().list();

  expect(workers.map((worker) => worker.id)).toEqual(["noa", "omar"]);
  expect(workers[0]?.hours.map((hours) => hours.weekday)).toEqual([
    2, 3, 4, 5, 6,
  ]);
  expect(await new WorkersRepository().getById("missing")).toBeNull();
});

it("creates, updates, replaces hours, and deletes a worker", async () => {
  const repository = new WorkersRepository();
  const created = await repository.create({
    accountId: "account-dana",
    serviceIds: ["cut"],
    names: { en: "Dana", he: "דנה" },
    phone: "",
    image: "",
    bio: "",
  });

  expect(created.hours).toEqual([]);
  expect(await repository.getById(created.id)).toEqual(created);

  const updated = await repository.update(created.id, { bio: "Colorist" });
  expect(updated?.bio).toBe("Colorist");
  expect(await repository.update("missing", { bio: "x" })).toBeNull();

  const hours = [{ weekday: 1 as const, startMinute: 600, endMinute: 720 }];
  expect(await repository.replaceHours(created.id, hours)).toMatchObject({
    hours,
  });
  expect(await repository.replaceHours("missing", hours)).toBeNull();

  expect(await repository.delete(created.id)).toBe(true);
  expect(await repository.getById(created.id)).toBeNull();
  expect(await repository.delete("missing")).toBe(false);
});
