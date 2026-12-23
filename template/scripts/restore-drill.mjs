import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
const dumpPath = process.argv[2] ?? "backups/rails.sql";
if (!url) {
  console.error("DATABASE_URL is required for a restore drill.");
  process.exit(1);
}

const source = new URL(url);
const drillName = "rails_restore_drill";
const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
const drillUrl = new URL(url);
drillUrl.pathname = "/" + drillName;

const started = Date.now();
const admin = postgres(adminUrl.toString(), { max: 1 });
try {
  await admin.unsafe(`drop database if exists ${drillName}`);
  await admin.unsafe(`create database ${drillName}`);
} finally {
  await admin.end({ timeout: 5 });
}

const sql = readFileSync(dumpPath, "utf8");
const restored = spawnSync("psql", [drillUrl.toString(), "-v", "ON_ERROR_STOP=1"], {
  input: sql,
  encoding: "utf8",
});
if (restored.status !== 0) {
  const docker = spawnSync(
    "docker",
    ["exec", "-i", "template-postgres-1", "psql", "-U", "rails", "-d", drillName, "-v", "ON_ERROR_STOP=1"],
    { input: sql, encoding: "utf8" },
  );
  if (docker.status !== 0) {
    console.error(docker.stderr || restored.stderr || "Restore failed.");
    process.exit(1);
  }
}

const original = postgres(url, { max: 1 });
const drill = postgres(drillUrl.toString(), { max: 1 });
try {
  const counts = async (client) => {
    const identities = await client`select count(*)::int as count from identities`;
    const appointments = await client`select count(*)::int as count from appointments`;
    return {
      identities: identities[0]?.count ?? 0,
      appointments: appointments[0]?.count ?? 0,
    };
  };
  const before = await counts(original);
  const after = await counts(drill);
  if (before.identities !== after.identities || before.appointments !== after.appointments) {
    throw new Error(
      "Restore drill counts differed: " + JSON.stringify({ before, after }),
    );
  }
  console.log(
    JSON.stringify({
      event: "restore_drill",
      ms: Date.now() - started,
      identities: after.identities,
      appointments: after.appointments,
    }),
  );
} finally {
  await original.end({ timeout: 5 });
  await drill.end({ timeout: 5 });
  const cleanup = postgres(adminUrl.toString(), { max: 1 });
  await cleanup.unsafe(`drop database if exists ${drillName}`);
  await cleanup.end({ timeout: 5 });
}

void source;
