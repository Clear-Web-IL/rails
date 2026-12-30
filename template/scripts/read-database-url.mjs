import { existsSync, readFileSync } from "node:fs";

export function readDatabaseUrl(env = process.env, envFile = ".env") {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (!existsSync(envFile)) return "";
  for (const line of readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const match = line.match(/^DATABASE_URL=(.*)$/);
    if (match?.[1]) return match[1].trim();
  }
  return "";
}
