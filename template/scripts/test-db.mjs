import { spawn } from "node:child_process";
import { readDatabaseUrl } from "./read-database-url.mjs";

const url = readDatabaseUrl();
if (!url) {
  console.error("DATABASE_URL is required for npm run test:db.");
  process.exit(1);
}

const child = spawn("npx", ["vitest", "run", "tests/db"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: url },
  shell: true,
});
child.on("exit", (code) => process.exit(code ?? 1));
