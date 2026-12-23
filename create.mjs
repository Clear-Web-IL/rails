#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { materialize, parseArgs, resolvePlan, usage } from "./generate.mjs";

let options;
try {
  options = parseArgs(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

if (!options.name || !/^[a-z][a-z0-9-]{0,99}$/.test(options.name)) {
  console.error(usage);
  process.exit(1);
}

const destination = resolve(options.name);
if (existsSync(destination)) {
  console.error(
    "Destination already exists: " +
      destination +
      ". Choose a new project name. Existing files were left unchanged.",
  );
  process.exit(1);
}

let plan;
try {
  plan = await resolvePlan(options);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

if (plan.autoAdded.length) {
  console.log(
    "Added required modules: " + plan.autoAdded.join(", "),
  );
}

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

materialize(plan, destination, options.name);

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
      options.name +
      "\n  npm ci",
  );
  process.exit(install.status ?? 1);
}

console.log(
  [
    "Next:",
    "  cd " + options.name,
    "  npm run dev",
    plan.resolved.includes("appointment-management")
      ? "Then send the booking request from the generated README."
      : "Then follow the generated README.",
  ].join("\n"),
);
