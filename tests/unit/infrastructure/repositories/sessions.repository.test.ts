import { expect, it } from "vitest";
import { SessionsRepository } from "@/src/infrastructure/repositories/sessions.repository";

it("creates, lists, and deletes sessions", async () => {
  const repository = new SessionsRepository();
  const created = await repository.create({
    accountId: "dana",
    expiresAt: Date.parse("2027-01-05T22:00:00.000Z"),
  });

  expect(await repository.getById(created.id)).toEqual(created);
  expect(await repository.listByAccountId("dana")).toEqual([created]);
  expect(await repository.delete(created.id)).toBe(true);
  expect(await repository.getById(created.id)).toBeNull();

  await repository.create({
    accountId: "dana",
    expiresAt: Date.parse("2027-01-06T22:00:00.000Z"),
  });
  expect(await repository.deleteByAccountId("dana")).toBe(1);
  expect(await repository.listByAccountId("dana")).toEqual([]);
});
