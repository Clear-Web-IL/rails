import { expect, it } from "vitest";
import { listServices } from "../../src/application/use-cases/catalog/list-services.use-case";
import { catalog } from "../fakes";

it("returns the business time zone with the public service list", async () => {
  await expect(listServices(catalog())()).resolves.toEqual({
    timeZone: "Asia/Jerusalem",
    services: [{ id: "cut", name: "Cut", durationMinutes: 30 }],
  });
});
