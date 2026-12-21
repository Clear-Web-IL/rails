import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const spec = pkg.name + "@" + pkg.version;
const result = spawnSync("npm", ["view", spec, "version"], {
  encoding: "utf8",
  shell: process.platform === "win32",
});
const output = (result.stdout ?? "") + (result.stderr ?? "");

if (result.status === 0 && result.stdout.trim() === pkg.version) {
  console.log(spec + " is already on npm.");
  process.exit(0);
}
if (output.includes("E404")) {
  console.log(spec + " is not on npm.");
  process.exit(1);
}

console.error(output.trim() || "npm view failed for " + spec);
process.exit(2);
