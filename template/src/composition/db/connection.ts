import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import type { Database } from "@/src/core/database";
import * as schema from "@/src/composition/db/schema";

export type { Database };

export function connectDatabase(url = process.env.DATABASE_URL): Database {
  if (!url) throw new Error("DATABASE_URL is required");
  const client = postgres(url, { max: 10, connect_timeout: 10 });
  const db = drizzle(client, { schema }) as PostgresJsDatabase<
    Record<string, unknown>
  >;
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

export type { Sql };
