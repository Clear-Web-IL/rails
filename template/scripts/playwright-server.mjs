import { spawn } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import postgres from "postgres";
import {
  browserDatabaseUrl,
  databaseName,
  maintenanceUrl,
} from "./browser-database.mjs";
import { readDatabaseUrl } from "./read-database-url.mjs";

const port = process.env.PLAYWRIGHT_PORT || "3054";
const sourceUrl = readDatabaseUrl();
const databaseUrl = browserDatabaseUrl(sourceUrl, {
  ci: Boolean(process.env.CI),
  override: process.env.PLAYWRIGHT_DATABASE_URL,
});

async function prepareDatabase(url) {
  if (!url) return;
  if (!process.env.CI && databaseName(url) === "rails_browser") {
    const admin = postgres(maintenanceUrl(url), { max: 1 });
    try {
      const existing = await admin`
        select 1 from pg_database where datname = ${"rails_browser"}
      `;
      if (!existing.length) {
        await admin.unsafe("create database rails_browser");
      }
    } finally {
      await admin.end({ timeout: 5 });
    }
  }

  await run("npm", ["run", "db:migrate"], {
    ...process.env,
    DATABASE_URL: url,
  });

  const sql = postgres(url, { max: 1 });
  try {
    const table = await sql`select to_regclass('public.appointments') as name`;
    if (table[0]?.name) await sql`truncate appointments`;
  } finally {
    await sql.end({ timeout: 5 });
  }
}

function run(command, args, env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env, shell: true });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(command + " exited " + code));
    });
  });
}

try {
  await prepareDatabase(databaseUrl);
} catch (error) {
  console.error(
    "Browser tests need PostgreSQL when DATABASE_URL is set. Start it with docker compose up -d --wait.",
  );
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const env = {
  ...process.env,
  NEXT_DIST_DIR: ".next-playwright",
  DATABASE_URL: databaseUrl,
  CONTACT_DELIVERY: "memory",
  OTP_DELIVERY: "memory",
};

function snapshot(path) {
  return existsSync(path) ? readFileSync(path, "utf8") : null;
}

function restore(path, contents) {
  if (contents !== null) writeFileSync(path, contents);
}

const tsconfig = snapshot("tsconfig.json");
const nextEnv = snapshot("next-env.d.ts");

try {
  await run("npm", ["run", "build"], env);
} catch (error) {
  restore("tsconfig.json", tsconfig);
  restore("next-env.d.ts", nextEnv);
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

restore("tsconfig.json", tsconfig);
restore("next-env.d.ts", nextEnv);

const server = spawn(
  "node",
  ["node_modules/next/dist/bin/next", "start", "-p", port],
  { stdio: "inherit", env },
);

const stop = () => {
  if (!server.killed) server.kill("SIGTERM");
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
process.on("exit", stop);
server.on("exit", (code) => process.exit(code ?? 1));
