import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { expectedReleaseCommit } from "./already-published.mjs";

function defaultSleep(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function verifyPublishedOnce(options = {}) {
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
    return {
      status: 1,
      retryable: true,
      message: output || "npm view failed for " + spec,
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(view.stdout.trim());
  } catch {
    return {
      status: 1,
      retryable: true,
      message: "Registry returned non-JSON metadata for " + spec,
    };
  }

  if (parsed.version !== pkg.version) {
    return {
      status: 1,
      retryable: false,
      message: "Published version " + parsed.version + " does not match " + pkg.version,
    };
  }
  if (!parsed.gitHead) {
    return {
      status: 1,
      retryable: true,
      message: spec + " is missing gitHead provenance.",
    };
  }
  if (parsed.gitHead !== expected) {
    return {
      status: 1,
      retryable: false,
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
      retryable: true,
      message: "alpha dist-tag is " + tags.alpha + ", expected " + pkg.version,
    };
  }

  return {
    status: 0,
    retryable: false,
    message:
      spec +
      " matches gitHead " +
      parsed.gitHead +
      " and alpha dist-tag " +
      tags.alpha +
      ".",
  };
}

export function verifyPublished(options = {}) {
  const attempts = options.attempts ?? 12;
  const delayMs = options.delayMs ?? 10_000;
  const sleep = options.sleep ?? defaultSleep;
  const log = options.log ?? console.error;
  let last = { status: 1, retryable: true, message: "npm view was not attempted." };

  for (let attempt = 1; attempt <= attempts; attempt++) {
    last = verifyPublishedOnce(options);
    if (last.status === 0 || !last.retryable || attempt === attempts) {
      return { status: last.status, message: last.message };
    }
    log(
      "Published metadata is not ready yet (attempt " +
        attempt +
        "/" +
        attempts +
        "): " +
        last.message,
    );
    sleep(delayMs);
  }

  return { status: last.status, message: last.message };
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
