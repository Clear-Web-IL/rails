import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { expectedReleaseCommit } from "./already-published.mjs";

export function verifyPublished(options = {}) {
  const pkg =
    options.pkg ??
    JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  const spec = pkg.name + "@" + pkg.version;
  const expected = options.expectedCommit ?? expectedReleaseCommit(options);
  const spawn = options.spawn ?? spawnSync;
  const view = spawn(
    "npm",
    ["view", spec, "version", "gitHead", "dist-tags", "--json"],
    { encoding: "utf8", shell: process.platform === "win32" },
  );
  const output = ((view.stdout ?? "") + (view.stderr ?? "")).trim();
  if ((view.status ?? 1) !== 0) {
    return { status: 1, message: output || "npm view failed for " + spec };
  }

  let parsed;
  try {
    parsed = JSON.parse(view.stdout.trim());
  } catch {
    return { status: 1, message: "Registry returned non-JSON metadata for " + spec };
  }

  if (parsed.version !== pkg.version) {
    return {
      status: 1,
      message: "Published version " + parsed.version + " does not match " + pkg.version,
    };
  }
  if (!parsed.gitHead) {
    return { status: 1, message: spec + " is missing gitHead provenance." };
  }
  if (parsed.gitHead !== expected) {
    return {
      status: 1,
      message:
        spec +
        " gitHead " +
        parsed.gitHead +
        " does not match release commit " +
        expected +
        ".",
    };
  }

  const tags =
    parsed["dist-tags"] ??
    parsed.distTags ??
    JSON.parse(
      spawn("npm", ["view", pkg.name, "dist-tags", "--json"], {
        encoding: "utf8",
        shell: process.platform === "win32",
      }).stdout || "{}",
    );
  if (tags.alpha !== pkg.version) {
    return {
      status: 1,
      message: "alpha dist-tag is " + tags.alpha + ", expected " + pkg.version,
    };
  }

  return {
    status: 0,
    message:
      spec +
      " matches gitHead " +
      parsed.gitHead +
      " and alpha dist-tag " +
      tags.alpha +
      ".",
  };
}

const invoked =
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (invoked) {
  const result = verifyPublished();
  if (result.status === 0) console.log(result.message);
  else console.error(result.message);
  process.exit(result.status);
}
