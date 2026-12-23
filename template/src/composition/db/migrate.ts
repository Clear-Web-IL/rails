import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import postgres from "postgres";

const scrypt = promisify(scryptCb);

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  return "scrypt$" + salt.toString("hex") + "$" + hash.toString("hex");
}

if (!process.env.DATABASE_URL && existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const match = line.match(/^DATABASE_URL=(.*)$/);
    if (match) process.env.DATABASE_URL = match[1];
  }
}

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is required to migrate.");
  process.exit(1);
}

const configPath = join(process.cwd(), "rails.config.json");
const config = existsSync(configPath)
  ? JSON.parse(readFileSync(configPath, "utf8"))
  : { migrationHistory: "legacy" };

const client = postgres(url, { max: 1 });
try {
  const tables = await client`
    select tablename from pg_tables where schemaname = 'public'
  `;
  const marker = await client`
    select to_regclass('public.rails_migration_history') as name
  `;
  if (marker[0]?.name) {
    const rows = await client`select history from rails_migration_history`;
    if (rows[0] && rows[0].history !== config.migrationHistory) {
      throw new Error(
        "Refusing to apply a " +
          config.migrationHistory +
          " migration history to a " +
          rows[0].history +
          " database.",
      );
    }
  } else if (tables.length && config.migrationHistory === "fresh") {
    throw new Error(
      "Refusing to apply a fresh module history to an existing database.",
    );
  }
  await migrate(drizzle(client), {
    migrationsFolder: join(
      dirname(fileURLToPath(import.meta.url)),
      "../../../drizzle",
    ),
  });
  await client`
    create table if not exists rails_migration_history (
      history text primary key
    )
  `;
  await client`
    insert into rails_migration_history (history)
    values (${config.migrationHistory ?? "legacy"})
    on conflict (history) do nothing
  `;
  const bootstrapEmail = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const bootstrapPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const identities = await client`select to_regclass('public.identities') as name`;
  if (bootstrapEmail && bootstrapPassword && identities[0]?.name) {
    const existing = await client`
      select id from identities where email = ${bootstrapEmail}
    `;
    if (!existing.length) {
      await client`
        insert into identities (id, role, token_hash, email, password_hash)
        values (
          ${"bootstrap-admin"},
          ${"administrator"},
          ${null},
          ${bootstrapEmail},
          ${await hashPassword(bootstrapPassword)}
        )
        on conflict (id) do nothing
      `;
    }
  }
  console.log("Migrations applied.");
} finally {
  await client.end({ timeout: 5 });
}
