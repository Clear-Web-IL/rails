import { expect, it } from "vitest";
import { identifyCaller } from "../../src/application/use-cases/identity/identify-caller.use-case";
import { Unauthenticated } from "../../src/entities/errors/appointment";
import { MemoryIdentity } from "../../src/infrastructure/repositories/identity.repository";

it("resolves a seeded token and rejects missing or unknown credentials", async () => {
  const identify = identifyCaller(new MemoryIdentity());
  await expect(identify(null)).rejects.toThrow(Unauthenticated);
  await expect(identify("nope")).rejects.toThrow(Unauthenticated);
  await expect(identify("local-admin")).resolves.toMatchObject({
    id: "admin",
    role: "administrator",
  });
});
