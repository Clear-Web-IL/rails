import { expect, it } from "vitest";
import { identifyCaller } from "../../src/modules/authentication/application/use-cases/identify-caller.use-case";
import { Unauthenticated } from "../../src/core/errors";
import { MemoryIdentity } from "../../src/modules/authentication/infrastructure/memory-identity.repository";

it("resolves a seeded token and rejects missing or unknown credentials", async () => {
  const identify = identifyCaller(new MemoryIdentity());
  await expect(identify(null)).rejects.toThrow(Unauthenticated);
  await expect(identify("nope")).rejects.toThrow(Unauthenticated);
  await expect(identify("local-admin")).resolves.toMatchObject({
    id: "admin",
    role: "administrator",
  });
});
