import { expect, it } from "vitest";
import { OtpChallengesRepository } from "@/src/infrastructure/repositories/otp-challenges.repository";

const challenge = {
  kind: "email" as const,
  value: "dana@example.test",
  purpose: "guest" as const,
  codeHash: "hashed",
  expiresAt: Date.parse("2027-01-05T10:10:00.000Z"),
  attempts: 0,
};

it("saves, reads, replaces, and deletes a challenge", async () => {
  const repository = new OtpChallengesRepository();

  expect(await repository.save(challenge)).toEqual(challenge);
  expect(
    await repository.get(challenge.kind, challenge.value, challenge.purpose),
  ).toEqual(challenge);

  const retried = { ...challenge, attempts: 1 };
  expect(await repository.save(retried)).toEqual(retried);
  expect(
    await repository.delete(challenge.kind, challenge.value, challenge.purpose),
  ).toBe(true);
  expect(
    await repository.get(challenge.kind, challenge.value, challenge.purpose),
  ).toBeNull();
});
