import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const [name, ...extra] = process.argv.slice(2);
if (!name || extra.length || !/^[a-z][a-z0-9-]{0,99}$/.test(name)) {
  console.error(
    "Usage: node create.mjs <project-name> (lowercase letters, digits and hyphens, starting with a letter)",
  );
  process.exit(1);
}
const destination = resolve(name);
const source = fileURLToPath(new URL("./template/", import.meta.url));
try {
  mkdirSync(destination);
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.error("Destination already exists. Choose a new project name.");
  process.exit(1);
}
const skip = new Set([
  ".next",
  "node_modules",
  ".git",
  "next-env.d.ts",
  "coverage",
]);
for (const entry of [
  "app",
  "src",
  "di",
  "tests",
  "README.md",
  "AGENTS.md",
  "ARCHITECTURE.md",
  ".gitignore",
  "eslint.config.mjs",
  "tsconfig.json",
  "package.json",
  "package-lock.json",
]) {
  cpSync(join(source, entry), join(destination, entry), {
    recursive: true,
    errorOnExist: true,
    force: false,
    filter: (path) =>
      !skip.has(basename(path)) && !basename(path).startsWith(".env"),
  });
}
for (const entry of ["package.json", "package-lock.json"]) {
  const path = join(destination, entry);
  const json = JSON.parse(readFileSync(path, "utf8"));
  json.name = name;
  if (json.packages) json.packages[""].name = name;
  writeFileSync(path, JSON.stringify(json, null, 2) + "\n");
}
console.log(
  "Created " +
    name +
    ". Enter the directory and run npm ci, npm run check, then npm start.",
);
