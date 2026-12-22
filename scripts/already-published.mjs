import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { runGit } from "./check-release.mjs";

export function viewPackage(spec, spawn = spawnSync) {
  const result = spawn("npm", ["view", spec, "version", "gitHead", "--json"], {
    encoding: "utf8",
    shell: process.platform === "win32",
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

export function parseView(result, version) {
  const output = (result.stdout ?? "") + (result.stderr ?? "");
  if (result.status === 0) {
    try {
      const parsed = JSON.parse(result.stdout.trim() || "null");
      if (parsed === version) {
        return { state: "published", version, gitHead: "" };
      }
      if (parsed && typeof parsed === "object") {
        return {
          state: "published",
          version: parsed.version ?? "",
          gitHead: parsed.gitHead ?? "",
        };
      }
    } catch {
      const lines = result.stdout.trim().split(/\s+/);
      if (lines[0] === version) {
        return { state: "published", version, gitHead: lines[1] ?? "" };
      }
    }
  }
  if (output.includes("E404")) {
    return { state: "unpublished" };
  }
  return { state: "error", output: output.trim() || "npm view failed" };
}

export function expectedReleaseCommit(options = {}) {
  const git = options.git ?? runGit;
  const env = options.env ?? process.env;
  const pkg =
    options.pkg ??
    JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  if (env.RELEASE_COMMIT) return env.RELEASE_COMMIT;
  const tag = "v" + pkg.version;
  const peeled = git(["rev-parse", tag + "^{commit}"]);
  if (peeled.status === 0 && peeled.stdout) return peeled.stdout;
  const head = git(["rev-parse", "HEAD"]);
  return head.status === 0 ? head.stdout : "";
}

export function alreadyPublished(options = {}) {
  const pkg =
    options.pkg ??
    JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  const spec = pkg.name + "@" + pkg.version;
  const view = options.view ?? viewPackage;
  const expected = options.expectedCommit ?? expectedReleaseCommit(options);
  const parsed = parseView(view(spec), pkg.version);

  if (parsed.state === "unpublished") {
    return { status: 1, message: spec + " is not on npm." };
  }
  if (parsed.state === "error") {
    return { status: 2, message: parsed.output };
  }
  if (parsed.version !== pkg.version) {
    return {
      status: 2,
      message: "Registry returned unexpected version " + parsed.version + ".",
    };
  }
  if (!parsed.gitHead) {
    return {
      status: 2,
      message: spec + " is on npm without gitHead provenance.",
    };
  }
  if (!expected) {
    return {
      status: 2,
      message: "Could not resolve the release commit for provenance comparison.",
    };
  }
  if (parsed.gitHead !== expected) {
    return {
      status: 2,
      message:
        spec +
        " is already on npm from " +
        parsed.gitHead +
        ", which does not match release commit " +
        expected +
        ".",
    };
  }
  return {
    status: 0,
    message: spec + " is already on npm from " + parsed.gitHead + ".",
  };
}

const invoked =
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (invoked) {
  const result = alreadyPublished();
  if (result.status === 0) console.log(result.message);
  else if (result.status === 1) console.log(result.message);
  else console.error(result.message);
  process.exit(result.status);
}
