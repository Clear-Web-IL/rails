import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { resolveSelection } from "../../src/core/manifest/graph";
import { discoverModules } from "../../src/core/manifest/registry";

function writeManifest(root: string, directory: string, manifest: unknown) {
  mkdirSync(join(root, directory), { recursive: true });
  writeFileSync(
    join(root, directory, "module.json"),
    JSON.stringify(manifest, null, 2),
  );
}

describe("module registry", () => {
  it("discovers shipped manifests and keeps directory IDs aligned", () => {
    const result = discoverModules("src/modules");
    expect(result.ok).toBe(true);
    expect(result.order.length).toBe(result.manifests.length);
    expect([...result.order].sort()).toEqual(
      result.manifests.map((manifest) => manifest.id).sort(),
    );
  });

  it("rejects a manifest whose id does not match its directory", () => {
    const root = mkdtempSync(join(tmpdir(), "rails-registry-"));
    writeManifest(root, "authentication", {
      id: "identity",
      dependencies: [],
    });
    const result = discoverModules(root);
    expect(result.ok).toBe(false);
    expect(result.errors.map((entry) => entry.code)).toContain("malformed");
  });

  it("accepts an arbitrary newly added manifest", () => {
    const root = mkdtempSync(join(tmpdir(), "rails-registry-"));
    writeManifest(root, "authentication", {
      id: "authentication",
      dependencies: [],
    });
    writeManifest(root, "billing", {
      id: "billing",
      dependencies: ["authentication"],
    });
    const discovered = discoverModules(root);
    expect(discovered.ok).toBe(true);
    const selected = resolveSelection(discovered.manifests, ["billing"]);
    expect(selected.ok).toBe(true);
    expect(selected.order).toEqual(["authentication", "billing"]);
  });

  it("reuses resolveSelection for exclusions, conflicts and missing modules", () => {
    const manifests = [
      { id: "authentication", dependencies: [] },
      {
        id: "billing",
        dependencies: ["authentication"],
        conflicts: ["legacy-billing"],
      },
      { id: "legacy-billing", dependencies: [] },
    ];
    expect(
      resolveSelection(manifests, ["billing"], ["authentication"]).ok,
    ).toBe(false);
    expect(
      resolveSelection(manifests, ["billing", "legacy-billing"]).errors.map(
        (entry) => entry.code,
      ),
    ).toContain("conflict");
    expect(resolveSelection(manifests, ["missing"]).ok).toBe(false);
  });
});
