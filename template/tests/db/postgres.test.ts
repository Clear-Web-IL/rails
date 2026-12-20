import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { POST } from "../../app/api/appointments/route";
import { closeApp } from "../../di/container";
import { appointmentInterval } from "../../src/entities/models/appointment";
import {
  connectDatabase,
  type Database,
} from "../../src/infrastructure/db/connection";
import { PostgresAppointments } from "../../src/infrastructure/repositories/postgres-appointments.repository";
import { assertBookingContract } from "../repository-contract";

const url = process.env.DATABASE_URL;
const start = Date.parse("2027-01-05T10:00:00Z");
const migrationsFolder = join(process.cwd(), "drizzle");

async function countAppointments(database: Database) {
  const rows = await database.client`select count(*)::int as count from appointments`;
  return rows[0]?.count ?? 0;
}

const post = (startAt: string) =>
  POST(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      body: JSON.stringify({ start: startAt }),
    }),
  );

if (!url) {
  it.skip("requires DATABASE_URL for PostgreSQL checks", () => {});
} else {
  let database: Database;
  let other: Database;

  beforeAll(async () => {
    database = connectDatabase(url);
    other = connectDatabase(url);
    await database.ping();
    await other.ping();
  });

  beforeEach(async () => {
    await database.client`truncate appointments`;
  });

  afterAll(async () => {
    await closeApp();
    await other.close();
    await database.close();
  });

  it("connects, answers a ping and closes cleanly", async () => {
    const probe = connectDatabase(url);
    await probe.ping();
    await probe.close();
  });

  it("reapplies migrations without dropping existing appointments", async () => {
    const booked = await new PostgresAppointments(database).reserve(
      appointmentInterval(start),
    );
    expect(booked).not.toBeNull();
    await migrate(database.db, { migrationsFolder });
    await migrate(database.db, { migrationsFolder });
    expect(await countAppointments(database)).toBe(1);
    const rows =
      await database.client`select worker_id, start_at, end_at from appointments`;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.worker_id).toBe("default");
  });

  it("keeps the PostgreSQL adapter on the shared booking contract", async () => {
    await assertBookingContract(new PostgresAppointments(database));
  });

  it("survives a new repository instance after the previous connection closes", async () => {
    const first = connectDatabase(url);
    const booked = await new PostgresAppointments(first).reserve(
      appointmentInterval(start),
    );
    expect(booked).not.toBeNull();
    await first.close();

    const restarted = connectDatabase(url);
    try {
      expect(
        await new PostgresAppointments(restarted).reserve(
          appointmentInterval(start),
        ),
      ).toBeNull();
      expect(await countAppointments(restarted)).toBe(1);
    } finally {
      await restarted.close();
    }
  });

  it("lets only one concurrent reservation win the same slot", async () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      await database.client`truncate appointments`;
      const interval = appointmentInterval(start);
      const results = await Promise.all([
        new PostgresAppointments(database).reserve(interval),
        new PostgresAppointments(other).reserve(interval),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await countAppointments(database)).toBe(1);
    }
  }, 60_000);

  it("lets only one concurrent reservation win a partial overlap", async () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      await database.client`truncate appointments`;
      const results = await Promise.all([
        new PostgresAppointments(database).reserve(appointmentInterval(start)),
        new PostgresAppointments(other).reserve(
          appointmentInterval(start + 15 * 60_000),
        ),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await countAppointments(database)).toBe(1);
    }
  }, 60_000);

  it("returns one 201 and one 409 when two requests race the same slot", async () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      await database.client`truncate appointments`;
      const responses = await Promise.all([
        post("2027-01-05T10:00:00Z"),
        post("2027-01-05T10:00:00Z"),
      ]);
      expect(responses.map((response) => response.status).sort()).toEqual([
        201, 409,
      ]);
      expect(await countAppointments(database)).toBe(1);
    }
  }, 60_000);

  it("returns one 201 and one 409 when two requests race a partial overlap", async () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      await database.client`truncate appointments`;
      const responses = await Promise.all([
        post("2027-01-05T10:00:00Z"),
        post("2027-01-05T10:15:00Z"),
      ]);
      expect(responses.map((response) => response.status).sort()).toEqual([
        201, 409,
      ]);
      expect(await countAppointments(database)).toBe(1);
    }
  }, 60_000);

  it("persists UTC bookings, rejects offset conflicts and allows adjacency", async () => {
    const created = await post("2027-01-05T10:00:00Z");
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({
      start: "2027-01-05T10:00:00.000Z",
      end: "2027-01-05T10:30:00.000Z",
    });
    expect((await post("2027-01-05T12:00:00+02:00")).status).toBe(409);
    expect((await post("2027-01-05T10:15:00Z")).status).toBe(409);
    expect((await post("2027-01-05T10:30:00Z")).status).toBe(201);
    expect(await countAppointments(database)).toBe(2);
  });

  it("rolls back a failed transaction and leaves no partial booking", async () => {
    await expect(
      database.db.transaction(async (tx) => {
        await tx.execute(sql`
          insert into appointments (id, worker_id, start_at, end_at)
          values (
            '11111111-1111-1111-1111-111111111111',
            'default',
            '2027-01-05T10:00:00Z',
            '2027-01-05T10:30:00Z'
          )
        `);
        throw new Error("forced failure");
      }),
    ).rejects.toThrow("forced failure");
    expect(await countAppointments(database)).toBe(0);
  });

  it("preserves unexpected database errors", async () => {
    const broken = connectDatabase("postgres://rails:rails@127.0.0.1:1/rails");
    await expect(
      new PostgresAppointments(broken).reserve(appointmentInterval(start)),
    ).rejects.toThrow();
    await broken.close();
  }, 15_000);
}
