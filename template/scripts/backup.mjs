import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

const url = process.env.DATABASE_URL;
const destination = process.argv[2] ?? "backups/rails.sql";
if (!url) {
  console.error("DATABASE_URL is required to back up.");
  process.exit(1);
}
mkdirSync(dirname(destination), { recursive: true });

const dump = spawnSync("pg_dump", ["--no-owner", "--format=plain", "--file", destination, url], {
  stdio: "inherit",
});
if (dump.status === 0) {
  console.log("Backup written to " + destination);
  process.exit(0);
}

const docker = spawnSync(
  "docker",
  ["exec", "template-postgres-1", "pg_dump", "-U", "rails", "--no-owner", "rails"],
  { encoding: "utf8" },
);
if (docker.status !== 0) {
  console.error(docker.stderr || "pg_dump failed.");
  process.exit(1);
}
const { writeFileSync } = await import("node:fs");
writeFileSync(destination, docker.stdout);
console.log("Backup written to " + destination);
