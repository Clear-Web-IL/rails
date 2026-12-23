import { expect, it } from "vitest";
import { defaultSite, validateSite } from "../../app/_content/site-config.mjs";

it("accepts the default barbershop site", () => {
  expect(validateSite(defaultSite).name).toBe("Barbershop");
});

it("rejects an invalid brand color", () => {
  expect(() =>
    validateSite({
      ...defaultSite,
      brand: { ...defaultSite.brand, accent: "brown" },
    }),
  ).toThrow("Accent must be a #RRGGBB color.");
});

it("rejects a missing business name", () => {
  expect(() => validateSite({ ...defaultSite, name: "  " })).toThrow(
    "Business name is required.",
  );
});
