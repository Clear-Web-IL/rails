import { expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { messages, fill } from "@/frontend/i18n/config";

function placeholders(value: string) {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

it("keeps English and Hebrew translation keys in parity", () => {
  expect(Object.keys(messages.he).sort()).toEqual(Object.keys(messages.en).sort());
  for (const key of Object.keys(messages.en) as (keyof typeof messages.en)[]) {
    expect(messages.en[key].length).toBeGreaterThan(0);
    expect(messages.he[key].length).toBeGreaterThan(0);
    expect(placeholders(messages.he[key])).toEqual(placeholders(messages.en[key]));
  }
});

it("fills named placeholders", () => {
  expect(fill("Hello {name}", { name: "Dana" })).toBe("Hello Dana");
});

it("keeps namespace dictionaries in English and Hebrew parity", () => {
  const roots = [
    "src/frontend/i18n/messages",
    "src/frontend/website/messages",
    ...(existsSync("src/frontend/features")
      ? readdirSync("src/frontend/features").map(
          (id) => `src/frontend/features/${id}/messages`,
        )
      : []),
  ];
  for (const root of roots) {
    const en = JSON.parse(readFileSync(join(root, "en.json"), "utf8"));
    const he = JSON.parse(readFileSync(join(root, "he.json"), "utf8"));
    expect(Object.keys(he).sort()).toEqual(Object.keys(en).sort());
  }
});
