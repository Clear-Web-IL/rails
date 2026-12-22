import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { validateManifests } from "../src/core/manifest/graph.mjs";

const modulesRoot = join(process.cwd(), "src/modules");

function loadGraph() {
  const manifests = readdirSync(modulesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) =>
      JSON.parse(
        readFileSync(join(modulesRoot, entry.name, "module.json"), "utf8"),
      ),
    );
  return validateManifests(manifests);
}

const graph = loadGraph();
const dependencies = new Map(
  graph.modules.map((module) => [module.id, new Set(module.dependencies)]),
);

function moduleFromPath(filePath) {
  const relativePath = relative(modulesRoot, filePath).replaceAll("\\", "/");
  if (relativePath.startsWith("..")) return null;
  return relativePath.split("/")[0] ?? null;
}

function targetFromImport(filePath, specifier) {
  if (!specifier.startsWith(".")) return null;
  const resolved = join(dirname(filePath), specifier).replaceAll("\\", "/");
  const match = resolved.match(/\/src\/modules\/([^/]+)\/(.+)$/);
  if (!match) return null;
  return { id: match[1], rest: match[2].replace(/\.ts$/, "") };
}

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Allow cross-module imports only through declared public contracts.",
    },
    schema: [],
  },
  create(context) {
    const check = (node, specifier) => {
      if (typeof specifier !== "string") return;
      const from = moduleFromPath(context.filename);
      if (!from) return;
      const target = targetFromImport(context.filename, specifier);
      if (!target || target.id === from) return;
      const declared = dependencies.get(from)?.has(target.id);
      const isPublic = target.rest === "public";
      if (!declared || !isPublic) {
        context.report({
          node,
          message:
            "Cross-module imports must use a declared dependency public contract.",
        });
      }
    };

    return {
      ImportDeclaration(node) {
        check(node, node.source.value);
      },
      ExportNamedDeclaration(node) {
        if (node.source) check(node, node.source.value);
      },
      ExportAllDeclaration(node) {
        check(node, node.source.value);
      },
      ImportExpression(node) {
        if (node.source.type === "Literal") check(node, node.source.value);
      },
    };
  },
};
