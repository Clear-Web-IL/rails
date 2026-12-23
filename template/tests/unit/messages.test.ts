import { expect, it } from "vitest";
import { messages } from "../../app/_content/messages";

it("keeps English and Hebrew translation keys in parity", () => {
  expect(Object.keys(messages.he).sort()).toEqual(Object.keys(messages.en).sort());
  for (const key of Object.keys(messages.en) as (keyof typeof messages.en)[]) {
    expect(messages.en[key].length).toBeGreaterThan(0);
    expect(messages.he[key].length).toBeGreaterThan(0);
  }
});
