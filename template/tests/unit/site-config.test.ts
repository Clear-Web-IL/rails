import { expect, it } from "vitest";
import {
  defaultSite,
  validateSite,
} from "../../src/frontend/config/site-config.mjs";

it("accepts the default barbershop site", () => {
  expect(validateSite(defaultSite).name).toBe("Barbershop");
  expect(validateSite(defaultSite).brand.logo).toBe("/brand/barbershop.svg");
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

it("rejects a remote logo", () => {
  expect(() =>
    validateSite({
      ...defaultSite,
      brand: { ...defaultSite.brand, logo: "https://example.com/logo.svg" },
    }),
  ).toThrow("Logo must be a local image path.");
});
