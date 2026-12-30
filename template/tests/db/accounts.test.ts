import { sessionToken } from "../session";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { POST as register } from "../../app/api/auth/register/route";
import { GET as session } from "../../app/api/session/route";
import { closeApp } from "@/src/composition/container";
import { seedBarbershop } from "@/src/composition/seed";
import { verifiedRegisterBody } from "../otp";
import {
  connectDatabase,
  type Database,
} from "@/src/composition/db/connection";
import { PostgresIdentity } from "@/src/modules/authentication/infrastructure/postgres-identity.repository";

const url = process.env.DATABASE_URL;
const migrationsFolder = join(process.cwd(), "drizzle");

if (!url) {
  it.skip("requires DATABASE_URL for PostgreSQL account checks", () => {});
} else {
  let database: Database;

  beforeAll(async () => {
    database = connectDatabase(url);
    await database.ping();
    await migrate(database.db, { migrationsFolder });
    await migrate(database.db, { migrationsFolder });
    await seedBarbershop(database.client);
  });

  afterAll(async () => {
    await closeApp();
    await database.close();
  });

  it("keeps seeded identities across repeated migrations and persists password sessions", async () => {
    const identities = await database.client`
      select count(*)::int as count from identities
    `;
    expect(identities[0]?.count).toBeGreaterThanOrEqual(5);
    expect(
      await new PostgresIdentity(database).findByToken(await sessionToken("dana")),
    ).toMatchObject({ id: "dana", role: "customer" });
    expect(
      await new PostgresIdentity(database).findByToken("nope"),
    ).toBeNull();

    const email = "persist-" + Date.now() + "@example.test";
    const created = await register(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          await verifiedRegisterBody(email, "long-enough", "Persisted Customer"),
        ),
      }),
    );
    expect(created.status).toBe(201);
    const body = await created.json();
    await closeApp();
    const again = await session(
      new Request("http://localhost/api/session", {
        headers: { Authorization: "Bearer " + body.token },
      }),
    );
    expect(again.status).toBe(200);
    expect(await again.json()).toMatchObject({ role: "customer" });
  });
}
