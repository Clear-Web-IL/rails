import { expect, it } from "vitest";
import { InputParseError } from "@/src/entities/errors/common";
import {
  epochFromZonedDateAndMinute,
  weekdayForZonedDate,
  zonedTimeWindows,
} from "@/src/entities/models/zoned-time";

it("converts a Jerusalem local time to epoch and weekday", () => {
  expect(weekdayForZonedDate("2027-01-05")).toBe(2);
  expect(
    epochFromZonedDateAndMinute("2027-01-05", 9 * 60, "Asia/Jerusalem"),
  ).toBe(Date.parse("2027-01-05T07:00:00.000Z"));
});

it("rejects a nonexistent local minute and chooses the earlier repeated minute", () => {
  expect(() =>
    epochFromZonedDateAndMinute("2027-03-14", 150, "America/New_York"),
  ).toThrow(InputParseError);
  expect(
    epochFromZonedDateAndMinute("2027-11-07", 90, "America/New_York"),
  ).toBe(Date.parse("2027-11-07T05:30Z"));
});

it("projects a half-hour DST change and omits a skipped calendar date", () => {
  expect(zonedTimeWindows("2027-10-03", 90, 180, "Australia/Lord_Howe")).toEqual([
    {
      start: Date.parse("2027-10-02T15:00Z"),
      end: Date.parse("2027-10-02T16:00Z"),
    },
  ]);
  expect(zonedTimeWindows("2011-12-30", 0, 1440, "Pacific/Apia")).toEqual([]);
});
