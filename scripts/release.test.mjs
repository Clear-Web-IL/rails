import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { checkRelease, runGit } from "./check-release.mjs";
import { alreadyPublished, parseView } from "./already-published.mjs";
import { verifyPublished } from "./verify-published.mjs";
import { futureSlot, nextOpenDate, weekdayInZone } from "../template/scripts/example-slot.mjs";

const pkg = {
  name: "@clearweb/create-rails",
  version: "0.1.0-alpha.3",
  publishConfig: { tag: "alpha" },
};

const dirs = [];

afterEach(() => {
  while (dirs.length) {
    rmSync(dirs.pop(), { recursive: true, force: true });
  }
});

function git(cwd, args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || args.join(" "));
  }
  return (result.stdout ?? "").trim();
}

function makeRepo({ annotated = true, lightweight = false, extraCommit = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "rails-release-"));
  dirs.push(dir);
  git(dir, ["init"]);
  git(dir, ["config", "user.email", "release@example.test"]);
  git(dir, ["config", "user.name", "Release Test"]);
  git(dir, ["checkout", "-b", "main"]);
  writeFileSync(join(dir, "README.md"), "release\n");
  git(dir, ["add", "README.md"]);
  git(dir, ["commit", "-m", "release"]);
  const release = git(dir, ["rev-parse", "HEAD"]);
  git(dir, ["update-ref", "refs/remotes/origin/main", release]);
  if (annotated) {
    git(dir, ["tag", "-a", "v0.1.0-alpha.3", "-m", "alpha.3"]);
  }
  if (lightweight) {
    git(dir, ["tag", "v0.1.0-alpha.3"]);
  }
  if (extraCommit) {
    writeFileSync(join(dir, "README.md"), "later\n");
    git(dir, ["add", "README.md"]);
    git(dir, ["commit", "-m", "later"]);
    git(dir, ["update-ref", "refs/remotes/origin/main", git(dir, ["rev-parse", "HEAD"])]);
  }
  return { dir, release };
}

describe("checkRelease", () => {
  it("allows a branch dry-run without a tag", () => {
    const result = checkRelease({
      pkg,
      publish: false,
      env: { GITHUB_REF: "refs/heads/main", GITHUB_REF_NAME: "main" },
    });
    assert.equal(result.status, 0);
  });

  it("rejects a mismatched tag name", () => {
    const result = checkRelease({
      pkg,
      publish: false,
      env: { GITHUB_REF: "refs/tags/v0.1.0-alpha.2", GITHUB_REF_NAME: "v0.1.0-alpha.2" },
    });
    assert.equal(result.status, 1);
    assert.match(result.message, /does not match/);
  });

  it("rejects publishing from a branch dispatch", () => {
    const result = checkRelease({
      pkg,
      publish: true,
      env: { GITHUB_REF: "refs/heads/main", GITHUB_REF_NAME: "main" },
    });
    assert.equal(result.status, 1);
    assert.match(result.message, /may dry-run but not publish/);
  });

  it("accepts an annotated version tag on origin/main", () => {
    const repo = makeRepo();
    const result = checkRelease({
      pkg,
      publish: true,
      env: {
        GITHUB_REF: "refs/tags/v0.1.0-alpha.3",
        GITHUB_REF_NAME: "v0.1.0-alpha.3",
      },
      git: (args) => runGit(args, repo.dir),
    });
    assert.equal(result.status, 0, result.message);
  });

  it("rejects a lightweight tag", () => {
    const repo = makeRepo({ annotated: false, lightweight: true });
    const result = checkRelease({
      pkg,
      publish: true,
      env: {
        GITHUB_REF: "refs/tags/v0.1.0-alpha.3",
        GITHUB_REF_NAME: "v0.1.0-alpha.3",
      },
      git: (args) => runGit(args, repo.dir),
    });
    assert.equal(result.status, 1);
    assert.match(result.message, /annotated/);
  });

  it("rejects a tag that is not HEAD", () => {
    const repo = makeRepo({ extraCommit: true });
    const result = checkRelease({
      pkg,
      publish: true,
      env: {
        GITHUB_REF: "refs/tags/v0.1.0-alpha.3",
        GITHUB_REF_NAME: "v0.1.0-alpha.3",
      },
      git: (args) => runGit(args, repo.dir),
    });
    assert.equal(result.status, 1);
    assert.match(result.message, /does not match HEAD/);
  });
});

describe("alreadyPublished", () => {
  it("reports an unpublished version", () => {
    const result = alreadyPublished({
      pkg,
      expectedCommit: "abc",
      view: () => ({
        status: 1,
        stdout: "",
        stderr: "npm error code E404\nnpm error 404",
      }),
    });
    assert.equal(result.status, 1);
  });

  it("skips only when gitHead matches the release commit", () => {
    const result = alreadyPublished({
      pkg,
      expectedCommit: "deadbeef",
      view: () => ({
        status: 0,
        stdout: JSON.stringify({
          version: "0.1.0-alpha.3",
          gitHead: "deadbeef",
        }),
        stderr: "",
      }),
    });
    assert.equal(result.status, 0);
  });

  it("fails when gitHead does not match", () => {
    const result = alreadyPublished({
      pkg,
      expectedCommit: "deadbeef",
      view: () => ({
        status: 0,
        stdout: JSON.stringify({
          version: "0.1.0-alpha.3",
          gitHead: "cafebabe",
        }),
        stderr: "",
      }),
    });
    assert.equal(result.status, 2);
    assert.match(result.message, /does not match/);
  });

  it("fails when gitHead is missing", () => {
    const result = alreadyPublished({
      pkg,
      expectedCommit: "deadbeef",
      view: () => ({
        status: 0,
        stdout: JSON.stringify({ version: "0.1.0-alpha.3" }),
        stderr: "",
      }),
    });
    assert.equal(result.status, 2);
    assert.match(result.message, /without gitHead/);
  });

  it("fails closed on unexpected registry errors", () => {
    const result = alreadyPublished({
      pkg,
      expectedCommit: "deadbeef",
      view: () => ({
        status: 1,
        stdout: "",
        stderr: "npm error code E500\nregistry unavailable",
      }),
    });
    assert.equal(result.status, 2);
  });
});

describe("parseView", () => {
  it("treats E404 as unpublished", () => {
    assert.equal(
      parseView({ status: 1, stdout: "", stderr: "E404" }, "0.1.0-alpha.3").state,
      "unpublished",
    );
  });
});

describe("verifyPublished", () => {
  const published = {
    version: "0.1.0-alpha.3",
    gitHead: "deadbeef",
    "dist-tags": { alpha: "0.1.0-alpha.3" },
  };

  it("retries a registry 404 and then accepts matching metadata", () => {
    let views = 0;
    const sleeps = [];
    const result = verifyPublished({
      pkg,
      expectedCommit: "deadbeef",
      attempts: 3,
      delayMs: 25,
      sleep: (ms) => sleeps.push(ms),
      log: () => {},
      spawn: () => {
        views += 1;
        if (views === 1) {
          return {
            status: 1,
            stdout: "",
            stderr: "npm error code E404\nnpm error 404",
          };
        }
        return { status: 0, stdout: JSON.stringify(published), stderr: "" };
      },
    });
    assert.equal(result.status, 0, result.message);
    assert.equal(views, 2);
    assert.deepEqual(sleeps, [25]);
  });

  it("fails after retrying a persistent registry 404", () => {
    let views = 0;
    const result = verifyPublished({
      pkg,
      expectedCommit: "deadbeef",
      attempts: 3,
      delayMs: 1,
      sleep: () => {},
      log: () => {},
      spawn: () => {
        views += 1;
        return {
          status: 1,
          stdout: "",
          stderr: "npm error code E404\nnpm error 404",
        };
      },
    });
    assert.equal(result.status, 1);
    assert.equal(views, 3);
    assert.match(result.message, /E404/);
  });

  it("does not retry a gitHead mismatch", () => {
    let views = 0;
    const result = verifyPublished({
      pkg,
      expectedCommit: "deadbeef",
      attempts: 3,
      delayMs: 1,
      sleep: () => {},
      log: () => {},
      spawn: () => {
        views += 1;
        return {
          status: 0,
          stdout: JSON.stringify({ ...published, gitHead: "cafebabe" }),
          stderr: "",
        };
      },
    });
    assert.equal(result.status, 1);
    assert.equal(views, 1);
    assert.match(result.message, /does not match/);
  });
});

describe("futureSlot", () => {
  it("picks a future Tuesday and a closed Monday with a 30-minute local noon interval", () => {
    const now = Date.parse("2026-12-22T10:00:00Z");
    const date = nextOpenDate({ now, weekday: 2, minDaysAhead: 7 });
    assert.equal(weekdayInZone(date), 2);
    assert.ok(date > "2026-12-22");
    const slot = futureSlot({ now, week: 0, weekday: 2 });
    assert.equal(slot.date, date);
    assert.equal(weekdayInZone(slot.closedDate), 1);
    assert.equal(Date.parse(slot.end) - Date.parse(slot.start), 30 * 60_000);
    assert.equal(slot.localStart, "12:00");
    const later = futureSlot({ now, week: 1, weekday: 3 });
    assert.equal(weekdayInZone(later.date), 3);
    assert.notEqual(later.date, slot.date);
  });
});
