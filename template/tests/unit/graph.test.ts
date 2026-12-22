import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  resolveSelection,
  validateManifests,
} from "../../src/core/manifest/graph";

const shipped = [
  "authentication",
  "worker-management",
  "service-management",
  "appointment-management",
].map((id) =>
  JSON.parse(readFileSync(`src/modules/${id}/module.json`, "utf8")),
);

describe("manifest graph", () => {
  it("accepts the shipped acyclic module graph", () => {
    const result = validateManifests(shipped);
    expect(result.ok).toBe(true);
    expect(result.order).toEqual([
      "authentication",
      "service-management",
      "worker-management",
      "appointment-management",
    ]);
  });

  it("resolves appointment management to its declared closure", () => {
    const result = resolveSelection(shipped, ["appointment-management"]);
    expect(result.ok).toBe(true);
    expect(result.order).toEqual([
      "authentication",
      "service-management",
      "worker-management",
      "appointment-management",
    ]);
  });

  it.each([
    ["malformed root", null, "malformed"],
    ["malformed id", [{ id: "Auth", dependencies: [] }], "malformed"],
    [
      "duplicate ids",
      [
        { id: "authentication", dependencies: [] },
        { id: "authentication", dependencies: [] },
      ],
      "duplicate",
    ],
    [
      "missing dependency",
      [{ id: "appointment-management", dependencies: ["authentication"] }],
      "missing",
    ],
    [
      "self cycle",
      [{ id: "authentication", dependencies: ["authentication"] }],
      "cycle",
    ],
    [
      "multi-module cycle",
      [
        { id: "authentication", dependencies: ["worker-management"] },
        { id: "worker-management", dependencies: ["authentication"] },
      ],
      "cycle",
    ],
  ])("rejects %s", (_label, manifests, code) => {
    const result = validateManifests(manifests);
    expect(result.ok).toBe(false);
    expect(result.errors.map((entry) => entry.code)).toContain(code);
  });

  it("rejects installing modules that declare a conflict", () => {
    const manifests = [
      { id: "authentication", dependencies: [], conflicts: ["billing"] },
      { id: "billing", dependencies: [] },
    ];
    expect(validateManifests(manifests).ok).toBe(true);
    const result = resolveSelection(manifests, ["authentication", "billing"]);
    expect(result.ok).toBe(false);
    expect(result.errors.map((entry) => entry.code)).toContain("conflict");
  });

  it("rejects an excluded required dependency", () => {
    const result = resolveSelection(
      shipped,
      ["appointment-management"],
      ["authentication"],
    );
    expect(result.ok).toBe(false);
    expect(result.errors.map((entry) => entry.code)).toContain("missing");
  });
});
