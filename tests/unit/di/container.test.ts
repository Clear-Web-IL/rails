import { expect, it } from "vitest";
import { getInjection } from "@/di/container";

it("resolves catalog, settings, availability, and seeded sign-in", async () => {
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

  const signedIn = await getInjection("ISignInUseCase")({
    email: "omar@example.test",
    phone: "",
    password: "password1",
  });
  expect(signedIn.principal.roles).toContain("administrator");
});
