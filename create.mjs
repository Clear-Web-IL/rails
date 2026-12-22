#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const usage =
  "Usage: npx @clearweb/create-rails <project-name> (lowercase letters, digits and hyphens, starting with a letter)";

const [name, ...extra] = process.argv.slice(2);
if (!name || extra.length || !/^[a-z][a-z0-9-]{0,99}$/.test(name)) {
  console.error(usage);
  process.exit(1);
}

const destination = resolve(name);
const source = fileURLToPath(new URL("./template/", import.meta.url));
try {
  mkdirSync(destination);
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  console.error(
    "Destination already exists: " +
      destination +
      ". Choose a new project name. Existing files were left unchanged.",
  );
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
  "tests",
  "rails.config.json",
  "README.md",
  "AGENTS.md",
  "ARCHITECTURE.md",
  "eslint.config.mjs",
  "eslint-rules",
  "tsconfig.json",
  "package.json",
  "package-lock.json",
  "docker-compose.yml",
  "env.example",
  "drizzle",
  "playwright.config.ts",
  "scripts",
]) {
  cpSync(join(source, entry), join(destination, entry), {
    recursive: true,
    errorOnExist: true,
    force: false,
    filter: (path) =>
      !skip.has(basename(path)) && !basename(path).startsWith(".env"),
  });
}
const ignoreSource = ["gitignore", ".gitignore", ".npmignore"]
  .map((entry) => join(source, entry))
  .find((path) => existsSync(path));
if (!ignoreSource) {
  console.error("The packaged template is missing its gitignore file.");
  process.exit(1);
}
cpSync(ignoreSource, join(destination, ".gitignore"));
for (const entry of ["package.json", "package-lock.json"]) {
  const path = join(destination, entry);
  const json = JSON.parse(readFileSync(path, "utf8"));
  json.name = name;
  if (json.packages) json.packages[""].name = name;
  writeFileSync(path, JSON.stringify(json, null, 2) + "\n");
}

console.log("Created " + destination);
const npmCli = [
  process.env.npm_execpath,
  join(dirname(process.execPath), "node_modules", "npm", "bin", "npm-cli.js"),
  join(
    dirname(process.execPath),
    "..",
    "lib",
    "node_modules",
    "npm",
    "bin",
    "npm-cli.js",
  ),
].find((path) => path && existsSync(path));
const install = npmCli
  ? spawnSync(process.execPath, [npmCli, "ci"], {
      cwd: destination,
      stdio: "inherit",
    })
  : spawnSync("npm", ["ci"], {
      cwd: destination,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
if (install.error || install.status !== 0) {
  console.error(
    "Dependency installation failed. The generated files were kept. Retry with:\n  cd " +
      name +
      "\n  npm ci",
  );
  process.exit(install.status ?? 1);
}

console.log(
  [
    "Next:",
    "  cd " + name,
    "  npm run dev",
    "Then send the booking request from the generated README.",
  ].join("\n"),
);
