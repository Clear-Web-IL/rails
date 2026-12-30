import { expect, it } from "vitest";
import { healthSchema } from "@/src/entities/models/health";

it("accepts a valid health model", () => {
  expect(
    healthSchema.parse({
      status: "ok",
      checkedAt: "2027-01-05T10:00:00.000Z",
    }),
  ).toEqual({
    status: "ok",
    checkedAt: "2027-01-05T10:00:00.000Z",
  });
});

it("rejects an invalid health timestamp", () => {
  expect(() =>
    healthSchema.parse({
      status: "ok",
      checkedAt: "tomorrow",
    }),
  ).toThrow();
});
