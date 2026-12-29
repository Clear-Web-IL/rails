import { expect, it } from "vitest";
import { DatabaseOperationError } from "@/src/entities/errors/common";
import { AccountsRepository } from "@/src/infrastructure/repositories/accounts.repository";

const createdAt = Date.parse("2027-01-01T00:00:00.000Z");

const dana = {
  email: "dana@example.test",
  phone: "0500000000",
  displayName: "Dana",
  passwordHash: "hashed",
  guest: false,
  roles: ["customer"] as ["customer"],
  createdAt,
};

it("creates, finds, updates, and deletes an account", async () => {
  const repository = new AccountsRepository();
  const created = await repository.create(dana);

  expect(await repository.getById(created.id)).toEqual(created);
  expect(await repository.getByEmail(dana.email)).toEqual(created);
  expect(await repository.getByPhone(dana.phone)).toEqual(created);

  const updated = await repository.update(created.id, { displayName: "Dana L" });
  expect(updated?.displayName).toBe("Dana L");
  expect(
    (await repository.updatePasswordHash(created.id, "next-hash"))?.passwordHash,
  ).toBe("next-hash");
  expect(await repository.update("missing", { displayName: "x" })).toBeNull();

  expect(await repository.delete(created.id)).toBe(true);
  expect(await repository.getById(created.id)).toBeNull();
});

it("rejects a duplicate email", async () => {
  const repository = new AccountsRepository();
  await repository.create(dana);

  await expect(
    repository.create({ ...dana, phone: "0500000001" }),
  ).rejects.toBeInstanceOf(DatabaseOperationError);

  await expect(
    repository.create({
      ...dana,
      email: "Dana@example.test",
      phone: "0500000002",
    }),
  ).rejects.toBeInstanceOf(DatabaseOperationError);
});
