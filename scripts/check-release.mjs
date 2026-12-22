import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

export function runGit(args, cwd = process.cwd()) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  return {
    status: result.status ?? 1,
    stdout: (result.stdout ?? "").trim(),
    stderr: (result.stderr ?? "").trim(),
  };
}

export function checkRelease(options = {}) {
  const pkg =
    options.pkg ??
    JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  const env = options.env ?? process.env;
  const git = options.git ?? runGit;
  const version = pkg.version;
  const ref = env.GITHUB_REF ?? "";
  const refName = env.GITHUB_REF_NAME ?? "";
  const publish =
    options.publish ??
    (env.RELEASE_PUBLISH === "true" || ref.startsWith("refs/tags/"));

  if (pkg.name !== "@clearweb/create-rails") {
    return fail("Unexpected package name: " + pkg.name);
  }
  if (!/^\d+\.\d+\.\d+-alpha\.\d+$/.test(version)) {
    return fail("Expected an alpha prerelease version, got " + version);
  }
  if (pkg.publishConfig?.tag !== "alpha") {
    return fail("publishConfig.tag must be alpha for this prerelease.");
  }

  const expectedTag = "v" + version;
  if (refName.startsWith("v") && refName !== expectedTag) {
    return fail("Tag " + refName + " does not match package version " + version);
  }

  if (!publish) {
    return ok("Release metadata ok: " + pkg.name + "@" + version);
  }

  if (ref.startsWith("refs/heads/") || (!ref.startsWith("refs/tags/") && refName !== expectedTag)) {
    return fail(
      "Publishing requires the annotated tag " +
        expectedTag +
        " on a reviewed main commit. Branch dispatch may dry-run but not publish.",
    );
  }
  if (refName && refName !== expectedTag) {
    return fail("Tag " + refName + " does not match package version " + version);
  }

  const tagType = git(["cat-file", "-t", expectedTag]);
  if (tagType.status !== 0) {
    return fail("Missing release tag " + expectedTag + ".");
  }
  if (tagType.stdout !== "tag") {
    return fail(expectedTag + " must be an annotated tag.");
  }

  const peeled = git(["rev-parse", expectedTag + "^{commit}"]);
  const head = git(["rev-parse", "HEAD"]);
  if (peeled.status !== 0 || head.status !== 0) {
    return fail("Could not resolve the release tag or HEAD.");
  }
  if (peeled.stdout !== head.stdout) {
    return fail(
      expectedTag +
        " points at " +
        peeled.stdout +
        ", which does not match HEAD " +
        head.stdout +
        ".",
    );
  }

  const main = git(["rev-parse", "--verify", "origin/main"]);
  if (main.status !== 0) {
    return fail("origin/main is required to confirm the reviewed release commit.");
  }
  const ancestor = git(["merge-base", "--is-ancestor", peeled.stdout, "origin/main"]);
  if (ancestor.status !== 0) {
    return fail(expectedTag + " is not on reviewed origin/main.");
  }

  return ok(
    "Release provenance ok: " +
      pkg.name +
      "@" +
      version +
      " at " +
      peeled.stdout,
  );
}

function ok(message) {
  return { status: 0, message };
}

function fail(message) {
  return { status: 1, message };
}

const invoked =
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (invoked) {
  const result = checkRelease();
  if (result.status === 0) console.log(result.message);
  else console.error(result.message);
  process.exit(result.status);
}
