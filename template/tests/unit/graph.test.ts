import { describe, expect, it } from "vitest";
import {
  resolveSelection,
  validateManifests,
} from "../../src/core/manifest/graph";
import { discoverModules } from "../../src/core/manifest/registry";

const shipped = discoverModules("src/modules").manifests;

describe("manifest graph", () => {
  it("accepts the shipped acyclic module graph", () => {
    const result = validateManifests(shipped);
    expect(result.ok).toBe(true);
    expect(result.order).toEqual(discoverModules("src/modules").order);
  });

  it("resolves customer management to authentication only", () => {
    if (!shipped.some((module) => module.id === "customer-management")) {
      return;
    }
    const result = resolveSelection(shipped, ["customer-management"]);
    expect(result.ok).toBe(true);
    expect(result.order).toEqual(["authentication", "customer-management"]);
  });

  it("resolves customer management alongside appointments", () => {
    if (
      !shipped.some((module) => module.id === "customer-management") ||
      !shipped.some((module) => module.id === "appointment-management")
    ) {
      return;
    }
    const result = resolveSelection(shipped, [
      "customer-management",
      "appointment-management",
    ]);
    expect(result.ok).toBe(true);
    expect(result.order).toEqual([
      "authentication",
      "customer-management",
      "service-management",
      "worker-management",
      "appointment-management",
    ]);
  });

  it("resolves appointment management to its declared closure", () => {
    if (!shipped.some((module) => module.id === "appointment-management")) {
      return;
    }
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
    if (!shipped.some((module) => module.id === "appointment-management")) {
      const result = resolveSelection(
        [{ id: "authentication", dependencies: [] }],
        ["authentication"],
        ["authentication"],
      );
      expect(result.ok).toBe(false);
      return;
    }
    const result = resolveSelection(
      shipped,
      ["appointment-management"],
      ["authentication"],
    );
    expect(result.ok).toBe(false);
    expect(result.errors.map((entry) => entry.code)).toContain("missing");
  });

  it("resolves a newly added module through the shared resolver", () => {
    const dependsOnAuth = shipped.some(
      (module) => module.id === "authentication",
    );
    const manifests = [
      ...shipped,
      {
        id: "billing",
        dependencies: dependsOnAuth ? ["authentication"] : [],
      },
    ];
    const result = resolveSelection(manifests, ["billing"]);
    expect(result.ok).toBe(true);
    expect(result.order).toEqual(
      dependsOnAuth ? ["authentication", "billing"] : ["billing"],
    );
  });
});
