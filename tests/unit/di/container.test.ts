import { afterEach, expect, it, vi } from "vitest";
import { getInjection } from "@/di/container";

afterEach(() => vi.restoreAllMocks());

it("resolves catalog, settings, availability, and sign-in", async () => {
  vi.spyOn(Date, "now").mockReturnValue(Date.parse("2027-01-05T06:00:00Z"));
  expect((await getInjection("IGetServiceUseCase")("cut")).durationMinutes).toBe(
    30,
  );
  expect((await getInjection("IGetSettingsUseCase")()).timeZone).toBe(
    "Asia/Jerusalem",
  );

  const slots = await getInjection("IGetAvailabilityUseCase")({
    workerId: "noa",
    serviceId: "cut",
    date: "2027-01-05",
  });
  expect(slots.length).toBeGreaterThan(0);

  const password = "test-password";
  const admin = await getInjection("IAccountsRepository").create({
    email: "admin-fixture@example.test",
    phone: "",
    displayName: "Test admin",
    passwordHash: await getInjection("IPasswordHasher").hash(password),
    roles: ["administrator"],
    guest: false,
    createdAt: Date.now(),
  });
  const signedIn = await getInjection("ISignInUseCase")({
    email: admin.email,
    phone: "",
    password,
  });
  expect(signedIn.principal.roles).toContain("administrator");
  expect(
    (await getInjection("IGetAccountUseCase")(signedIn.principal)).email,
  ).toBe(admin.email);
  expect(
    (await getInjection("IListAccountsUseCase")(signedIn.principal)).length,
  ).toBeGreaterThan(0);
});
