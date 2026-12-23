import { expect, it } from "vitest";
import {
  localizedServiceName,
  namedService,
} from "@/src/modules/service-management/entities/service";
import { MemoryServices } from "@/src/modules/service-management/infrastructure/memory-service.repository";
import { updateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import { InvalidBooking } from "@/src/core/errors";
import { admin } from "../fakes";

it("stores a name for each language and falls back to the default name", () => {
  const cut = namedService("cut", "Cut", 30, { he: "תספורת" });
  expect(cut.id).toBe("cut");
  expect(cut.name).toBe("Cut");
  expect(cut.names).toEqual({ en: "Cut", he: "תספורת" });
  expect(localizedServiceName(cut, "en")).toBe("Cut");
  expect(localizedServiceName(cut, "he")).toBe("תספורת");

  const missing = namedService("cut", "Cut", 30);
  expect(localizedServiceName(missing, "he")).toBe("Cut");
  expect(() => namedService("cut", "", 30)).toThrow(RangeError);
});

it("keeps the service identifier when a language name changes", async () => {
  const catalog = new MemoryServices();
  expect(await catalog.getService("cut")).toMatchObject({
    id: "cut",
    name: "Cut",
    names: { en: "Cut", he: "תספורת" },
    durationMinutes: 30,
  });

  const updated = await updateService(catalog)(admin, "cut", {
    names: { he: "גזירה" },
  });
  expect(updated).toMatchObject({
    id: "cut",
    name: "Cut",
    durationMinutes: 30,
    names: { en: "Cut", he: "גזירה" },
  });

  await expect(
    updateService(catalog)(admin, "cut", { names: { en: "" } }),
  ).rejects.toThrow(InvalidBooking);
  expect(await catalog.getService("cut")).toMatchObject({
    name: "Cut",
    names: { he: "גזירה" },
    durationMinutes: 30,
  });

  await catalog.updateService("cut", {
    names: { en: "Cut", he: "תספורת" },
  });
});
