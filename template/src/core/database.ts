import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type { Sql } from "postgres";

export type Database = {
  client: Sql;
  db: PostgresJsDatabase<Record<string, unknown>>;
  ping: () => Promise<void>;
  close: () => Promise<void>;
};
