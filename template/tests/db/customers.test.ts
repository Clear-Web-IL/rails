import { sessionToken } from "../session";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { GET as getOwn, PATCH as updateOwn } from "../../app/api/customers/me/route";
import { GET as getCustomer } from "../../app/api/customers/[id]/route";
import { closeApp } from "@/src/composition/container";
import { seedBarbershop } from "@/src/composition/seed";
import {
  connectDatabase,
  type Database,
} from "@/src/composition/db/connection";
import { PostgresCustomers } from "@/src/modules/customer-management/infrastructure/postgres-customer.repository";

const url = process.env.DATABASE_URL;
const migrationsFolder = join(process.cwd(), "drizzle");

if (!url) {
  it.skip("requires DATABASE_URL for PostgreSQL customer checks", () => {});
} else {
  let database: Database;

  beforeAll(async () => {
    database = connectDatabase(url);
    await database.ping();
    await migrate(database.db, { migrationsFolder });
    await seedBarbershop(database.client);
    await migrate(database.db, { migrationsFolder });
    await seedBarbershop(database.client);
  });

  afterAll(async () => {
    await database.client`
      update customers set display_name = 'Dana', phone = '' where id = 'dana'
    `;
    await closeApp();
    await database.close();
  });

  it("keeps customer profiles after a repeated migration", async () => {
    const customers = new PostgresCustomers(database);
    const saved = await customers.saveProfile({
      id: "dana",
      displayName: "Dana Persistent",
      phone: "050-2222222",
    });
    expect(saved.displayName).toBe("Dana Persistent");
    await migrate(database.db, { migrationsFolder });
    await seedBarbershop(database.client);
    expect(await customers.getProfile("dana")).toMatchObject({
      displayName: "Dana Persistent",
      phone: "050-2222222",
    });
  });

  it("persists an authorized profile update and hides another customer", async () => {
    const updated = await updateOwn(
      new Request("http://localhost/api/customers/me", {
        method: "PATCH",
        headers: {
          Authorization: "Bearer " + (await sessionToken("dana")) + "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ displayName: "Dana Stored" }),
      }),
    );
    expect(updated.status).toBe(200);
    await closeApp();
    const own = await getOwn(
      new Request("http://localhost/api/customers/me", {
        headers: { Authorization: "Bearer " + (await sessionToken("dana")) + "" },
      }),
    );
    expect(await own.json()).toMatchObject({ displayName: "Dana Stored" });
    const hidden = await getCustomer(
      new Request("http://localhost/api/customers/dana", {
        headers: { Authorization: "Bearer " + (await sessionToken("yael")) + "" },
      }),
      { params: Promise.resolve({ id: "dana" }) },
    );
    expect(hidden.status).toBe(404);
  });
}
