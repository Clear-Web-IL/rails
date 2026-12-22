import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { validateManifests } from "../../src/core/manifest/graph";

const modulesRoot = "src/modules";
const manifests = readdirSync(modulesRoot).map((id) =>
  JSON.parse(readFileSync(join(modulesRoot, id, "module.json"), "utf8")),
);
const graph = validateManifests(manifests);
const dependencies = new Map(
  graph.modules.map((module) => [module.id, new Set(module.dependencies)]),
);

function walk(dir: string, files: string[] = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else if (/\.(ts|tsx)$/.test(name)) files.push(path);
  }
  return files;
}

function moduleOf(file: string) {
  const parts = relative(modulesRoot, file).split(/[\\/]/);
  return parts[0];
}

function importedModule(fromFile: string, specifier: string) {
  if (!specifier.startsWith(".")) return null;
  const resolved = join(dirname(fromFile), specifier).replaceAll("\\", "/");
  const match = resolved.match(/src\/modules\/([^/]+)\/(.+)$/);
  if (!match) return null;
  return { id: match[1], rest: match[2] };
}

describe("module import graph", () => {
  it("loads a valid shipped manifest graph", () => {
    expect(graph.ok).toBe(true);
  });

  it("allows only declared public contracts across modules", () => {
    const violations: string[] = [];
    for (const file of walk(modulesRoot)) {
      const from = moduleOf(file);
      const source = readFileSync(file, "utf8");
      const imports = [
        ...source.matchAll(
          /(?:import|export)[\s\S]*?from\s+["']([^"']+)["']|import\s*\(\s*["']([^"']+)["']\s*\)/g,
        ),
      ].map((match) => match[1] ?? match[2]);
      for (const specifier of imports) {
        const target = importedModule(file, specifier);
        if (!target || target.id === from) continue;
        const allowed = dependencies.get(from)?.has(target.id) ?? false;
        const isPublic =
          target.rest === "public" || target.rest === "public.ts";
        if (!allowed || !isPublic) {
          violations.push(`${file} -> ${specifier}`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
