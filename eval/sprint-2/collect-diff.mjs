import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const skip = new Set(["node_modules", ".next", "coverage", "next-env.d.ts"]);

function walk(root, dir = root, files = []) {
  for (const entry of readdirSync(dir)) {
    if (skip.has(entry) || entry.endsWith(".tsbuildinfo")) continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(root, path, files);
    else files.push(relative(root, path).replaceAll("\\", "/"));
  }
  return files.sort();
}

const [fresh, current] = process.argv.slice(2);
if (!fresh || !current) {
  console.error("Usage: node collect-diff.mjs <fresh-dir> <current-dir>");
  process.exit(1);
}

const before = new Set(walk(fresh));
const after = new Set(walk(current));
const paths = [...new Set([...before, ...after])].sort();

for (const path of paths) {
  const left = before.has(path) ? readFileSync(join(fresh, path), "utf8") : null;
  const right = after.has(path) ? readFileSync(join(current, path), "utf8") : null;
  if (left === right) continue;
  if (left === null) console.log("A " + path);
  else if (right === null) console.log("D " + path);
  else console.log("M " + path);
}
