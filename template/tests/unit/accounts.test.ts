import { expect, it } from "vitest";
import { recoverAccount } from "@/src/modules/authentication/application/use-cases/recover-account.use-case";
import { registerAccount } from "@/src/modules/authentication/application/use-cases/register-account.use-case";
import { resetPassword } from "@/src/modules/authentication/application/use-cases/reset-password.use-case";
import { signInWithPassword } from "@/src/modules/authentication/application/use-cases/sign-in.use-case";
import { AccountExists, InvalidAccount, Unauthenticated } from "@/src/core/errors";
import { MemoryIdentity } from "@/src/modules/authentication/infrastructure/memory-identity.repository";
import { identifyCaller } from "@/src/modules/authentication/application/use-cases/identify-caller.use-case";

it("registers a customer account and rejects a duplicate email", async () => {
  const identities = new MemoryIdentity({ demo: false });
  const register = registerAccount(identities, () => 1);
  const created = await register({
    email: "Noa@Example.TEST",
    password: "long-enough",
  });
  expect(created.identity).toMatchObject({ role: "customer" });
  await expect(
    register({ email: "noa@example.test", password: "long-enough" }),
  ).rejects.toThrow(AccountExists);
  await expect(
    register({ email: "bad", password: "short" }),
  ).rejects.toThrow(InvalidAccount);
});

it("issues the same recovery result for known and unknown emails", async () => {
  const identities = new MemoryIdentity({ demo: false });
  await registerAccount(identities, () => 1)({
    email: "yael@example.test",
    password: "long-enough",
  });
  const recover = recoverAccount(identities, () => 1);
  const known = await recover("yael@example.test");
  const unknown = await recover("missing@example.test");
  expect(known.message).toBe(unknown.message);
  expect(unknown.token).toBeNull();
  expect(known.token).toEqual(expect.any(String));
});

it("resets a password with a recovery token and rejects reuse or expiry", async () => {
  let now = 1_000;
  const identities = new MemoryIdentity({ demo: false, clock: () => now });
  const registered = await registerAccount(identities, () => now)({
    email: "omar@example.test",
    password: "long-enough",
  });
  const recovered = await recoverAccount(identities, () => now)(
    "omar@example.test",
  );
  await resetPassword(identities, () => now)(recovered.token!, "new-password");
  await expect(
    signInWithPassword(identities, () => now)(
      "omar@example.test",
      "new-password",
    ),
  ).resolves.toMatchObject({ identity: { id: registered.identity.id } });
  await expect(
    resetPassword(identities, () => now)(recovered.token!, "another-password"),
  ).rejects.toThrow(Unauthenticated);
  const again = await recoverAccount(identities, () => now)("omar@example.test");
  now += 60 * 60 * 1000 + 1;
  await expect(
    resetPassword(identities, () => now)(again.token!, "expired-password"),
  ).rejects.toThrow(Unauthenticated);
  await expect(
    identifyCaller(identities)(registered.token),
  ).rejects.toThrow(Unauthenticated);
});
