import { expect, it } from "vitest";
import {
  createServiceSchema,
  serviceSchema,
} from "@/src/entities/models/service";
import {
  hoursSchema,
  workerSchema,
} from "@/src/entities/models/worker";

const cut = {
  id: "cut",
  names: { en: "Cut", he: "תספורת" },
  durationMinutes: 30,
  price: 80,
  image: "",
  description: "",
};

const noa = {
  id: "noa",
  accountId: "account-noa",
  serviceIds: ["cut", "style"],
  names: { en: "Noa", he: "נועה" },
  hours: [{ weekday: 2 as const, startMinute: 9 * 60, endMinute: 17 * 60 }],
  phone: "",
  image: "",
  bio: "",
};

it("accepts a valid service and rejects a non-positive duration", () => {
  expect(serviceSchema.parse(cut)).toEqual(cut);
  expect(() =>
    createServiceSchema.parse({ ...cut, id: undefined, durationMinutes: 0 }),
  ).toThrow();
});

it("accepts a worker with weekly hours and rejects overlapping weekdays", () => {
  expect(workerSchema.parse(noa)).toEqual(noa);
  expect(() =>
    hoursSchema.parse({ weekday: 2, startMinute: 600, endMinute: 540 }),
  ).toThrow();
  expect(() =>
    workerSchema.parse({
      ...noa,
      hours: [
        { weekday: 2, startMinute: 540, endMinute: 600 },
        { weekday: 2, startMinute: 660, endMinute: 720 },
      ],
    }),
  ).toThrow();
});
