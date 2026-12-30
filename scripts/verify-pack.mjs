import { spawn, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { futureSlot } from "../template/scripts/example-slot.mjs";

const args = process.argv.slice(2);
if (args.length > 1 || (args.length === 1 && args[0] !== "--smoke")) {
  throw new Error("Usage: npm run pack:check -- [--smoke]");
}
const smoke = args.includes("--smoke");
const root = fileURLToPath(new URL("..", import.meta.url));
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
const npmSpawn = (args, cwd, stdio) =>
  npmCli
    ? { command: process.execPath, args: [npmCli, ...args], options: { cwd, stdio } }
    : {
        command: "npm",
        args,
        options: { cwd, stdio, shell: process.platform === "win32" },
      };
const runNpm = (args, cwd = root) => {
  const { command, args: spawnArgs, options } = npmSpawn(args, cwd, "inherit");
  const result = spawnSync(command, spawnArgs, options);
  if (result.status !== 0) {
    throw new Error(command + " " + spawnArgs.join(" ") + " failed");
  }
};
const run = (command, args, cwd = root) => {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error(command + " " + args.join(" ") + " failed");
  }
};

runNpm(["pack", "--silent"]);
const tarball = readdirSync(root).find(
  (name) => name.startsWith("clearweb-create-rails-") && name.endsWith(".tgz"),
);
if (!tarball) {
  console.error("npm pack did not produce a tarball.");
  process.exit(1);
}

const packed = join(root, tarball);
const work = mkdtempSync(join(tmpdir(), "create-rails-pack-"));
let server;

const stop = async () => {
  if (!server?.pid) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], {
      stdio: "ignore",
    });
  } else {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      try {
        server.kill("SIGTERM");
      } catch {
        // The server already exited.
      }
    }
  }
  await Promise.race([
    new Promise((resolve) => server.once("exit", resolve)),
    new Promise((resolve) => setTimeout(resolve, 3000)),
  ]);
};
const remove = (path) => {
  rmSync(path, {
    recursive: true,
    force: true,
    maxRetries: 20,
    retryDelay: 100,
  });
};
const assertGuestBrowserPrune = (appDir, customers) => {
  const guestSpec = join(appDir, "tests", "browser", "guest.spec.ts");
  const guestProfile = join(appDir, "tests", "browser", "guest-profile.spec.ts");
  if (!existsSync(guestSpec)) {
    throw new Error("Appointment generation omitted guest booking browser coverage.");
  }
  if (readFileSync(guestSpec, "utf8").includes("/profile")) {
    throw new Error(
      "Guest booking browser coverage must not require the customer profile page.",
    );
  }
  if (customers) {
    if (!existsSync(guestProfile)) {
      throw new Error("Full generation omitted guest profile denial coverage.");
    }
  } else if (existsSync(guestProfile)) {
    throw new Error(
      "Appointment-only generation kept customer profile browser coverage.",
    );
  }
};

try {
  runNpm(["install", packed], work);

  const packedRoot = join(work, "node_modules", "@clearweb", "create-rails");
  const generator = join(packedRoot, "create.mjs");
  if (!existsSync(generator)) {
    throw new Error("Packed install did not include the generator executable.");
  }
  for (const entry of [
    "CUSTOMIZE.md",
    "examples/barbershop.json",
    "examples/clinic.json",
  ]) {
    if (!existsSync(join(packedRoot, entry))) {
      throw new Error("Packed install is missing " + entry);
    }
  }

  const invalid = spawnSync(process.execPath, [generator, "Studio"], {
    cwd: work,
    encoding: "utf8",
  });
  if (invalid.status === 0) {
    throw new Error("Invalid project names must fail.");
  }

  run(process.execPath, [generator, "studio"], work);
  const app = join(work, "studio");
  for (const entry of [
    "app",
    "src",
    "tests",
    "package.json",
    "rails.config.json",
    "eslint-rules",
    "AGENTS.md",
    ".gitignore",
    "docker-compose.yml",
    "env.example",
    "drizzle",
    "scripts",
    "vitest.config.ts",
  ]) {
    if (!existsSync(join(app, entry))) {
      throw new Error("Generated root is missing " + entry);
    }
  }
  if (!existsSync(join(app, "node_modules"))) {
    throw new Error("Generator did not install dependencies from the lockfile.");
  }
  if (existsSync(join(app, "template"))) {
    throw new Error("Generated app must not nest the template directory.");
  }
  assertGuestBrowserPrune(app, true);

  const before = readdirSync(app).sort().join("\n");
  const overwrite = spawnSync(process.execPath, [generator, "studio"], {
    cwd: work,
    encoding: "utf8",
  });
  if (overwrite.status === 0) {
    throw new Error("Existing destinations must be refused.");
  }
  if (readdirSync(app).sort().join("\n") !== before) {
    throw new Error("Refusing an existing destination changed files.");
  }

  const port = "3456";
  const started = npmSpawn(["run", "dev", "--", "-p", port], app, "ignore");
  server = spawn(started.command, started.args, {
    ...started.options,
    detached: process.platform !== "win32",
  });

  const slot = futureSlot();
  const body = JSON.stringify({
    start: slot.start,
    serviceId: "cut",
    workerId: "noa",
  });
  let token = "";
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const signedIn = await fetch("http://127.0.0.1:" + port + "/api/auth/sign-in", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          identifier: "dana@example.test",
          password: "local-password",
        }),
      });
      if (signedIn.ok) {
        token = (await signedIn.json()).token;
        break;
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  if (!token) {
    throw new Error("Expected the generated app to sign in the local customer.");
  }
  let created;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      created = await fetch("http://127.0.0.1:" + port + "/api/appointments", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer " + token,
        },
        body,
      });
      if (created.ok || created.status === 409) break;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  if (!created || created.status !== 201) {
    throw new Error("Expected HTTP 201 from the generated booking endpoint.");
  }
  const appointment = await created.json();
  if (appointment.end !== slot.end) {
    throw new Error("Unexpected appointment payload: " + JSON.stringify(appointment));
  }
  const duplicate = await fetch("http://127.0.0.1:" + port + "/api/appointments", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + token,
    },
    body,
  });
  if (duplicate.status !== 409) {
    throw new Error("Expected HTTP 409 for a duplicate booking.");
  }
  const pkg = JSON.parse(readFileSync(join(app, "package.json"), "utf8"));
  if (pkg.name !== "studio") {
    throw new Error("Generated package name was not rewritten.");
  }
  const variants = [
    ["minimal", ["--modules", "none"]],
    ["authonly", ["--modules", "authentication"]],
    ["appoint", ["--modules", "appointment-management"]],
    ["customers", ["--modules", "customer-management"]],
    ["backend", ["--profile", "backend"]],
  ];
  for (const [name, flags] of smoke ? [] : variants) {
    console.time(`Pack variant ${name}`);
    run(process.execPath, [generator, name, ...flags], work);
    runNpm(["run", "check"], join(work, name));
    console.timeEnd(`Pack variant ${name}`);
  }
  const appointDir = join(work, smoke ? "appoint-smoke" : "appoint");
  if (smoke) {
    run(
      process.execPath,
      [generator, "appoint-smoke", "--modules", "appointment-management"],
      work,
    );
  }
  assertGuestBrowserPrune(appointDir, false);

  const invalidDest = join(work, "invalid-graph");
  const invalidGraph = spawnSync(
    process.execPath,
    [generator, "invalid-graph", "--modules", "appointment-management", "--without", "authentication"],
    { cwd: work, encoding: "utf8" },
  );
  if (invalidGraph.status === 0) {
    throw new Error("Invalid module graphs must fail.");
  }
  if (existsSync(invalidDest)) {
    throw new Error("Invalid module graphs must not write files.");
  }

  const clinicConfig = join(packedRoot, "examples", "clinic.json");
  run(process.execPath, [generator, "clinic", "--config", clinicConfig], work);
  const clinic = join(work, "clinic");
  const clinicSite = readFileSync(join(clinic, "src", "frontend", "config", "site.ts"), "utf8");
  if (!clinicSite.includes("Neighbourhood Clinic") || !clinicSite.includes("#1f4f6b")) {
    throw new Error("Packed clinic profile did not write the clinic branding.");
  }
  const clinicPkg = JSON.parse(readFileSync(join(clinic, "rails.config.json"), "utf8"));
  if (clinicPkg.language !== "he") {
    throw new Error("Packed clinic profile did not keep the Hebrew default language.");
  }
  if (!smoke) {
    runNpm(["run", "check"], clinic);
  }

  const selective = smoke ? "siteminimal" : "minimal";
  if (smoke) {
    run(process.execPath, [generator, selective, "--modules", "none"], work);
  }
  const minimal = join(work, selective);
  for (const entry of [
    "src/frontend/config/site-config.mjs",
    "src/frontend/config/site-config.d.mts",
    "FRONTEND_ARCHITECTURE.md",
  ]) {
    if (!existsSync(join(minimal, entry))) {
      throw new Error("Selective generation pruned " + entry);
    }
  }

  const invalidSite = join(work, "invalid-site.json");
  writeFileSync(
    invalidSite,
    JSON.stringify({ site: { name: "Broken", brand: { accent: "blue" } } }),
  );
  const invalidSiteDest = join(work, "invalid-site");
  const invalidSiteRun = spawnSync(
    process.execPath,
    [generator, "invalid-site", "--config", invalidSite],
    { cwd: work, encoding: "utf8" },
  );
  if (invalidSiteRun.status === 0) {
    throw new Error("Invalid site configuration must fail.");
  }
  if (existsSync(invalidSiteDest)) {
    throw new Error("Invalid site configuration must not write files.");
  }

  console.log(`Packed generator ${smoke ? "smoke" : "full"} verification passed in ${work}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await stop();
  remove(work);
  remove(packed);
}
