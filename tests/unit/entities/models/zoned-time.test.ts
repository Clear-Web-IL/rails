import { expect, it } from "vitest";
import {
  epochFromZonedDateAndMinute,
  weekdayForZonedDate,
} from "@/src/entities/models/zoned-time";

it("converts a Jerusalem local time to epoch and weekday", () => {
  expect(weekdayForZonedDate("2027-01-05", "Asia/Jerusalem")).toBe(2);
  expect(
    epochFromZonedDateAndMinute("2027-01-05", 9 * 60, "Asia/Jerusalem"),
  ).toBe(Date.parse("2027-01-05T07:00:00.000Z"));
});
