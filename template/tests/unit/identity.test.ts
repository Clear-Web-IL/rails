import { expect, it } from "vitest";
import { identifyCaller } from "@/src/modules/authentication/application/use-cases/identify-caller.use-case";
import { signInWithPassword } from "@/src/modules/authentication/application/use-cases/sign-in.use-case";
import { Unauthenticated } from "@/src/core/errors";
import { MemoryIdentity } from "@/src/modules/authentication/infrastructure/memory-identity.repository";
import { localAccounts } from "@/src/modules/authentication/infrastructure/seed";

it("rejects missing and unknown credentials", async () => {
  const identify = identifyCaller(new MemoryIdentity());
  await expect(identify(null)).rejects.toThrow(Unauthenticated);
  await expect(identify("nope")).rejects.toThrow(Unauthenticated);
});

it("signs in with email and password and expires the session", async () => {
  let now = Date.parse("2027-01-05T10:00:00Z");
  const identities = new MemoryIdentity({ clock: () => now });
  const created = await identities.createAccount({
    role: "customer",
    email: "new-dana@example.test",
    password: "correct-horse",
  });
  const signIn = signInWithPassword(identities, () => now);
  const session = await signIn("new-dana@example.test", "correct-horse");
  await expect(identifyCaller(identities)(session.token)).resolves.toMatchObject({
    id: created.id,
    role: "customer",
  });
  await expect(signIn("new-dana@example.test", "wrong-password")).rejects.toThrow(
    Unauthenticated,
  );
  now += 12 * 60 * 60 * 1000 + 1;
  await expect(identifyCaller(identities)(session.token)).rejects.toThrow(
    Unauthenticated,
  );
});

it("signs in a seeded local account with its password", async () => {
  const identities = new MemoryIdentity();
  const session = await signInWithPassword(identities, Date.now)(
    localAccounts.admin.email,
    localAccounts.admin.password,
  );
  await expect(identifyCaller(identities)(session.token)).resolves.toMatchObject({
    id: "admin",
    role: "administrator",
  });
});
