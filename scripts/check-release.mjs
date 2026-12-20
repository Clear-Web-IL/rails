import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
const tag = process.env.GITHUB_REF_NAME ?? "";
const version = pkg.version;

if (pkg.name !== "@clearweb/create-rails") {
  console.error("Unexpected package name: " + pkg.name);
  process.exit(1);
}
if (!/^\d+\.\d+\.\d+-alpha\.\d+$/.test(version)) {
  console.error("Expected an alpha prerelease version, got " + version);
  process.exit(1);
}
if (pkg.publishConfig?.tag !== "alpha") {
  console.error("publishConfig.tag must be alpha for this prerelease.");
  process.exit(1);
}
if (tag.startsWith("v") && tag !== "v" + version) {
  console.error("Tag " + tag + " does not match package version " + version);
  process.exit(1);
}
console.log("Release metadata ok: " + pkg.name + "@" + version);
