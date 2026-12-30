import { expect, it } from "vitest";
import { listServices } from "@/src/modules/service-management/application/use-cases/list-services.use-case";
import { config, services } from "../fakes";

it("returns the business time zone with the public service list", async () => {
  await expect(listServices(services(), config())()).resolves.toEqual({
    timeZone: "Asia/Jerusalem",
    services: [
      {
        id: "cut",
        name: "Cut",
        names: { en: "Cut", he: "תספורת" },
        durationMinutes: 30,
        price: 0,
        image: "",
        description: "",
      },
    ],
  });
});
