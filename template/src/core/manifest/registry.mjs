import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { resolveSelection, validateManifests } from "./graph.mjs";

function error(code, message, path = []) {
  return { code, message, path };
}

export function discoverModules(modulesRoot) {
  const errors = [];
  const manifests = [];
  if (!existsSync(modulesRoot)) {
    return { ok: true, manifests: [], modules: [], order: [], errors: [] };
  }

  for (const entry of readdirSync(modulesRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const manifestPath = join(modulesRoot, entry.name, "module.json");
    if (!existsSync(manifestPath)) {
      errors.push(
        error(
          "malformed",
          `Module directory ${entry.name} is missing module.json.`,
          [entry.name],
        ),
      );
      continue;
    }
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(manifestPath, "utf8"));
    } catch {
      errors.push(
        error("malformed", `Manifest ${entry.name} is not valid JSON.`, [
          entry.name,
        ]),
      );
      continue;
    }
    if (!parsed || typeof parsed !== "object" || parsed.id !== entry.name) {
      errors.push(
        error(
          "malformed",
          `Manifest id ${parsed?.id ?? "missing"} does not match directory ${entry.name}.`,
          [entry.name],
        ),
      );
    }
    manifests.push(parsed);
  }

  if (errors.length) {
    return { ok: false, manifests, modules: [], order: [], errors };
  }

  const graph = validateManifests(manifests);
  return { ...graph, manifests };
}

export function resolveDiscoveredSelection(
  modulesRoot,
  selected,
  excluded = [],
) {
  const discovered = discoverModules(modulesRoot);
  if (!discovered.ok) return discovered;
  return {
    ...resolveSelection(discovered.manifests, selected, excluded),
    manifests: discovered.manifests,
  };
}
