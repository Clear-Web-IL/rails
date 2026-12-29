import { expect, it } from "vitest";
import { SettingsRepository } from "@/src/infrastructure/repositories/settings.repository";

it("returns default settings and applies an update", async () => {
  const repository = new SettingsRepository();

  expect((await repository.get()).timeZone).toBe("Asia/Jerusalem");
  expect(
    (await repository.update({ bookingEnabled: false })).bookingEnabled,
  ).toBe(false);
  expect((await repository.get()).bookingEnabled).toBe(false);
});
