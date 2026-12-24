import { describe, expect, it } from "vitest";
import {
  composeUi,
  resolveSelection,
  validateManifests,
} from "@/src/core/manifest/graph";
import { discoverModules } from "@/src/core/manifest/registry";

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

  it("composes website UI from resolved manifests", () => {
    const result = composeUi(shipped, discoverModules("src/modules").order, "full-stack");
    expect(result.ok).toBe(true);
    expect(result.routes.map((route) => route.path)).toEqual(
      expect.arrayContaining([
        "/",
        "/about",
        "/contact",
        "/privacy-policy",
        "/accessibility-statement",
        "/terms-of-use",
      ]),
    );
    expect(result.files).toEqual(
      expect.arrayContaining([
        "app/(site)/page.tsx",
        "src/frontend/website/components/PublicShell.tsx",
        "src/frontend/lib/api.ts",
        "src/frontend/composition/contributions.ts",
        "src/frontend/config/site.ts",
        "src/frontend/config/site-config.mjs",
        "src/frontend/config/site-config.d.mts",
      ]),
    );
    if (shipped.some((module) => module.id === "authentication")) {
      expect(result.routes.map((route) => route.path)).toContain("/sign-in");
    }
    if (shipped.some((module) => module.id === "appointment-management")) {
      expect(result.routes.map((route) => route.path)).toContain("/book");
    }
    if (shipped.some((module) => module.id === "customer-management")) {
      expect(result.routes.map((route) => route.path)).toContain("/profile");
    }
  });

  it("omits appointment UI when appointments are not resolved", () => {
    if (!shipped.some((module) => module.id === "customer-management")) {
      return;
    }
    const resolved = resolveSelection(shipped, ["customer-management"]);
    expect(resolved.ok).toBe(true);
    const result = composeUi(shipped, resolved.order, "full-stack");
    expect(result.ok).toBe(true);
    expect(result.routes.map((route) => route.path)).toContain("/profile");
    expect(result.routes.map((route) => route.path)).not.toContain("/book");
    expect(result.files).not.toContain("app/(customer)/book/page.tsx");
    expect(result.files).not.toContain(
      "src/frontend/features/appointment-management/public.ts",
    );
    expect(result.messages).not.toContain(
      "src/frontend/features/appointment-management/messages/en.json",
    );
  });

  it("omits the website shell for backend generation", () => {
    const result = composeUi(shipped, discoverModules("src/modules").order, "backend");
    expect(result.ok).toBe(true);
    expect(result.routes).toEqual([]);
    expect(result.files).toEqual([]);
  });

  it("rejects colliding UI routes from installed modules", () => {
    const manifests = [
      {
        id: "authentication",
        dependencies: [],
        ui: { routes: [{ path: "/desk", file: "app/(site)/desk/page.tsx", area: "public" }] },
      },
      {
        id: "billing",
        dependencies: [],
        ui: { routes: [{ path: "/desk", file: "app/(staff)/desk/page.tsx", area: "staff" }] },
      },
    ];
    expect(validateManifests(manifests).ok).toBe(true);
    const result = composeUi(manifests, ["authentication", "billing"], "full-stack");
    expect(result.ok).toBe(false);
    expect(result.errors.map((entry) => entry.code)).toContain("collision");
  });

  it("rejects a malformed UI contribution", () => {
    const result = validateManifests([
      { id: "authentication", dependencies: [], ui: { routes: "book" } },
    ]);
    expect(result.ok).toBe(false);
    expect(result.errors.map((entry) => entry.code)).toContain("malformed");
  });
});
