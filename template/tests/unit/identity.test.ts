import { expect, it } from "vitest";
import { identifyCaller } from "@/src/modules/authentication/application/use-cases/identify-caller.use-case";
import { signInWithPassword } from "@/src/modules/authentication/application/use-cases/sign-in.use-case";
import { Unauthenticated } from "@/src/core/errors";
import { MemoryIdentity } from "@/src/modules/authentication/infrastructure/memory-identity.repository";
it("resolves a seeded token and rejects missing or unknown credentials", async () => {
  const identify = identifyCaller(new MemoryIdentity());
  await expect(identify(null)).rejects.toThrow(Unauthenticated);
  await expect(identify("nope")).rejects.toThrow(Unauthenticated);
  await expect(identify("local-admin")).resolves.toMatchObject({
    id: "admin",
    role: "administrator",
  });
});

it("rejects demo tokens when demo authentication is disabled", async () => {
  const identities = new MemoryIdentity({ demo: false });
  const identify = identifyCaller(identities);
  await expect(identify("local-admin")).rejects.toThrow(Unauthenticated);
  await expect(identities.findByToken("local-dana")).resolves.toBeNull();
});

it("signs in with email and password and expires the session", async () => {
  let now = Date.parse("2027-01-05T10:00:00Z");
  const identities = new MemoryIdentity({ demo: false, clock: () => now });
  const created = await identities.createAccount({
    role: "customer",
    email: "dana@example.test",
    password: "correct-horse",
  });
  const signIn = signInWithPassword(identities, () => now);
  const session = await signIn("dana@example.test", "correct-horse");
  await expect(identifyCaller(identities)(session.token)).resolves.toMatchObject({
    id: created.id,
    role: "customer",
  });
  await expect(signIn("dana@example.test", "wrong-password")).rejects.toThrow(
    Unauthenticated,
  );
  now += 12 * 60 * 60 * 1000 + 1;
  await expect(identifyCaller(identities)(session.token)).rejects.toThrow(
    Unauthenticated,
  );
});
