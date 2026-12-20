import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import * as schema from "./schema";

export type Database = {
  client: Sql;
  db: PostgresJsDatabase<typeof schema>;
  ping: () => Promise<void>;
  close: () => Promise<void>;
};

export function connectDatabase(url = process.env.DATABASE_URL): Database {
  if (!url) throw new Error("DATABASE_URL is required");
  const client = postgres(url, { max: 10, connect_timeout: 10 });
  const db = drizzle(client, { schema });
  return {
    client,
    db,
    async ping() {
      await client`select 1`;
    },
    async close() {
      await client.end({ timeout: 5 });
    },
  };
}
