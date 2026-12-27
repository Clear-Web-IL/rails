import { sessionToken } from "../session";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { GET } from "../../app/api/availability/route";
import { GET as listAppointments } from "../../app/api/appointments/route";
import { GET as getAppointment } from "../../app/api/appointments/[id]/route";
import { POST as cancel } from "../../app/api/appointments/[id]/cancel/route";
import { PATCH } from "../../app/api/appointments/[id]/route";
import { POST } from "../../app/api/appointments/route";
import { PATCH as updateService } from "../../app/api/services/[id]/route";
import { PATCH as updateSettings } from "../../app/api/settings/route";
import { PUT as replaceHours } from "../../app/api/workers/[id]/hours/route";
import { GET as listSchedule } from "../../app/api/schedules/[workerId]/appointments/route";
import { closeApp, setClock } from "@/src/composition/container";
import { appointmentInterval } from "@/src/modules/appointment-management/entities/appointment";
import { seedBarbershop } from "@/src/composition/seed";
import {
  connectDatabase,
  type Database,
} from "@/src/composition/db/connection";
import { PostgresAppointments } from "@/src/modules/appointment-management/infrastructure/postgres-appointments.repository";
import { PostgresIdentity } from "@/src/modules/authentication/infrastructure/postgres-identity.repository";
import { PostgresServices } from "@/src/modules/service-management/infrastructure/postgres-service.repository";
import { PostgresAssignments } from "@/src/modules/worker-management/infrastructure/postgres-assignment.repository";
import { PostgresWorkers } from "@/src/modules/worker-management/infrastructure/postgres-worker.repository";
import { assertBookingContract } from "../repository-contract";

const url = process.env.DATABASE_URL;
const start = Date.parse("2027-01-05T10:00:00Z");
const migrationsFolder = join(process.cwd(), "drizzle");

async function countAppointments(database: Database) {
  const rows = await database.client`select count(*)::int as count from appointments`;
  return rows[0]?.count ?? 0;
}

function booking(
  workerId: string,
  offsetMinutes = 0,
  durationMinutes = 30,
  ownerId: string | null = "dana",
) {
  return {
    ...appointmentInterval(start + offsetMinutes * 60_000, durationMinutes),
    workerId,
    serviceId: "cut",
    ownerId,
  };
}

const auth = async () => ({
  Authorization: "Bearer " + (await sessionToken("dana")),
  "Content-Type": "application/json",
});

const post = async (
  startAt: string,
  workerId = "noa",
  serviceId = "cut",
  token?: string,
) =>
  POST(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + (token ?? (await sessionToken("dana"))),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ start: startAt, workerId, serviceId }),
    }),
  );

const availability = (query: string) =>
  GET(new Request("http://localhost/api/availability?" + query));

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
    await migrate(database.db, { migrationsFolder });
    await seedBarbershop(database.client);
  });

  beforeEach(async () => {
    await database.client`truncate appointments`;
    await database.client`update services set name = 'Cut', name_he = 'תספורת', duration_minutes = 30, price_cents = 0, image = '', description = '' where id = 'cut'`;
    await database.client`update services set name = 'Cut and style', name_he = 'תספורת ועיצוב', duration_minutes = 45, price_cents = 0, image = '', description = '' where id = 'style'`;
    await database.client`update workers set name = 'Noa', name_he = 'נועה' where id = 'noa'`;
    await database.client`update workers set name = 'Omar', name_he = 'עומר' where id = 'omar'`;
    await database.client`update workers set phone = '', image = '', bio = ''`;
    await database.client`delete from worker_hours`;
    await seedBarbershop(database.client);
    setClock(() => Date.parse("2027-01-04T10:00:00Z"));
  });

  afterAll(async () => {
    await database.client`truncate appointments`;
    await database.client`update services set name = 'Cut', name_he = 'תספורת', duration_minutes = 30, price_cents = 0, image = '', description = '' where id = 'cut'`;
    await database.client`update services set name = 'Cut and style', name_he = 'תספורת ועיצוב', duration_minutes = 45, price_cents = 0, image = '', description = '' where id = 'style'`;
    await database.client`update workers set name = 'Noa', name_he = 'נועה' where id = 'noa'`;
    await database.client`update workers set name = 'Omar', name_he = 'עומר' where id = 'omar'`;
    await database.client`update workers set phone = '', image = '', bio = ''`;
    await database.client`delete from worker_hours`;
    await seedBarbershop(database.client);
    await closeApp();
    await other.close();
    await database.close();
  });

  it("persists worker phone, image and bio", async () => {
    const workers = new PostgresWorkers(database);
    await workers.updateWorker("noa", {
      phone: "050-6666666",
      image: "https://example.test/noa.png",
      bio: "Senior barber.",
    });
    expect(await workers.getWorker("noa")).toMatchObject({
      id: "noa",
      phone: "050-6666666",
      image: "https://example.test/noa.png",
      bio: "Senior barber.",
    });
    await workers.updateWorker("noa", { phone: "", image: "", bio: "" });
  });

  it("persists service price, image and description", async () => {
    const services = new PostgresServices(database);
    await services.updateService("cut", {
      price: 80,
      image: "https://example.test/cut.png",
      description: "Classic haircut.",
    });
    expect(await services.getService("cut")).toMatchObject({
      id: "cut",
      price: 80,
      image: "https://example.test/cut.png",
      description: "Classic haircut.",
    });
    await services.updateService("cut", {
      price: 0,
      image: "",
      description: "",
    });
  });

  it("connects, answers a ping and closes cleanly", async () => {
    const probe = connectDatabase(url);
    await probe.ping();
    await probe.close();
  });

  it("reapplies migrations without dropping existing appointments", async () => {
    const booked = await new PostgresAppointments(database).reserve(
      booking("noa"),
    );
    expect(booked).not.toBeNull();
    await migrate(database.db, { migrationsFolder });
    await seedBarbershop(database.client);
    await migrate(database.db, { migrationsFolder });
    await seedBarbershop(database.client);
    expect(await countAppointments(database)).toBe(1);
    const rows =
      await database.client`select worker_id, service_id, start_at, end_at from appointments`;
    expect(rows).toHaveLength(1);
    expect(rows[0]?.worker_id).toBe("noa");
    expect(rows[0]?.service_id).toBe("cut");
  });

  it("keeps the PostgreSQL adapter on the shared booking contract", async () => {
    await assertBookingContract(new PostgresAppointments(database));
  });

  it("survives a new repository instance after the previous connection closes", async () => {
    const first = connectDatabase(url);
    const booked = await new PostgresAppointments(first).reserve(booking("noa"));
    expect(booked).not.toBeNull();
    await first.close();

    const restarted = connectDatabase(url);
    try {
      expect(
        await new PostgresAppointments(restarted).reserve(booking("noa")),
      ).toBeNull();
      expect(await countAppointments(restarted)).toBe(1);
    } finally {
      await restarted.close();
    }
  });

  it("lets only one concurrent reservation win the same slot", async () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      await database.client`truncate appointments`;
      const interval = booking("noa");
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
        new PostgresAppointments(database).reserve(booking("noa")),
        new PostgresAppointments(other).reserve(booking("noa", 15)),
      ]);
      expect(results.filter(Boolean)).toHaveLength(1);
      expect(await countAppointments(database)).toBe(1);
    }
  }, 60_000);

  it("lets both workers book 10:00 concurrently and rejects a second overlap", async () => {
    for (let attempt = 0; attempt < 20; attempt++) {
      await database.client`truncate appointments`;
      const results = await Promise.all([
        new PostgresAppointments(database).reserve(booking("noa")),
        new PostgresAppointments(other).reserve(booking("omar")),
      ]);
      expect(results.filter(Boolean)).toHaveLength(2);
      expect(await countAppointments(database)).toBe(2);
      expect(
        await new PostgresAppointments(database).reserve(booking("noa", 15)),
      ).toBeNull();
      expect(
        await new PostgresAppointments(other).reserve(booking("omar")),
      ).toBeNull();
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

  it("lets both workers book 10:00 through HTTP and rejects later overlaps", async () => {
    const responses = await Promise.all([
      post("2027-01-05T10:00:00Z", "noa"),
      post("2027-01-05T10:00:00Z", "omar"),
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([
      201, 201,
    ]);
    expect((await post("2027-01-05T10:15:00Z", "noa")).status).toBe(409);
    expect((await post("2027-01-05T10:00:00Z", "omar")).status).toBe(409);
    expect((await post("2027-01-05T06:00:00Z", "noa")).status).toBe(400);
    expect((await post("2027-01-05T10:00:00Z", "missing")).status).toBe(400);
    expect(await countAppointments(database)).toBe(2);
  });

  it("persists UTC bookings, rejects offset conflicts and allows adjacency", async () => {
    const created = await post("2027-01-05T10:00:00Z");
    expect(created.status).toBe(201);
    expect(await created.json()).toMatchObject({
      start: "2027-01-05T10:00:00.000Z",
      end: "2027-01-05T10:30:00.000Z",
      workerId: "noa",
      serviceId: "cut",
    });
    expect((await post("2027-01-05T12:00:00+02:00")).status).toBe(409);
    expect((await post("2027-01-05T10:15:00Z")).status).toBe(409);
    expect((await post("2027-01-05T10:30:00Z")).status).toBe(201);
    expect(await countAppointments(database)).toBe(2);
  });

  it("keeps a stored interval after the service duration changes", async () => {
    const created = await post("2027-01-05T10:00:00Z");
    expect(created.status).toBe(201);
    const catalog = new PostgresServices(database);
    expect(await catalog.updateServiceDuration("cut", 45)).toMatchObject({
      durationMinutes: 45,
    });
    const rows =
      await database.client`select start_at, end_at from appointments`;
    expect(new Date(rows[0]?.start_at as string).toISOString()).toBe(
      "2027-01-05T10:00:00.000Z",
    );
    expect(new Date(rows[0]?.end_at as string).toISOString()).toBe(
      "2027-01-05T10:30:00.000Z",
    );
    const later = await post("2027-01-05T11:00:00Z");
    expect(later.status).toBe(201);
    expect(await later.json()).toMatchObject({
      end: "2027-01-05T11:45:00.000Z",
    });
  });

  it("returns PostgreSQL availability for both workers and the longer service", async () => {
    expect((await post("2027-01-05T10:00:00Z", "noa")).status).toBe(201);
    const noa = await availability(
      "serviceId=cut&workerId=noa&date=2027-01-05",
    );
    expect(noa.status).toBe(200);
    const noaStarts = ((await noa.json()).slots as { start: string }[]).map(
      (slot) => slot.start,
    );
    expect(noaStarts).toContain("2027-01-05T07:00:00.000Z");
    expect(noaStarts).not.toContain("2027-01-05T10:00:00.000Z");
    expect(noaStarts).toContain("2027-01-05T10:30:00.000Z");

    const omar = await availability(
      "serviceId=cut&workerId=omar&date=2027-01-05",
    );
    const omarStarts = ((await omar.json()).slots as { start: string }[]).map(
      (slot) => slot.start,
    );
    expect(omarStarts).not.toContain("2027-01-05T07:00:00.000Z");
    expect(omarStarts).toContain("2027-01-05T10:00:00.000Z");

    const style = await post("2027-01-05T11:00:00Z", "omar", "style");
    expect(style.status).toBe(201);
    expect(await style.json()).toMatchObject({
      end: "2027-01-05T11:45:00.000Z",
      serviceId: "style",
    });
  });

  it("rolls back a failed transaction and leaves no partial booking", async () => {
    await expect(
      database.db.transaction(async (tx) => {
        await tx.execute(sql`
          insert into appointments (id, worker_id, service_id, start_at, end_at)
          values (
            '11111111-1111-1111-1111-111111111111',
            'noa',
            'cut',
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
      new PostgresAppointments(broken).reserve(booking("noa")),
    ).rejects.toThrow();
    await broken.close();
  }, 15_000);

  it("cancels at the cutoff, frees the slot and keeps a rejected cancellation booked", async () => {
    const created = await post("2027-01-05T10:00:00Z");
    const appointment = await created.json();
    setClock(() => Date.parse("2027-01-05T08:00:00Z"));
    const cancelled = await cancel(
      new Request("http://localhost/cancel", { headers: await auth() }),
      {
        params: Promise.resolve({ id: appointment.id }),
      },
    );
    expect(cancelled.status).toBe(200);
    expect(
      (await database.client`select status from appointments where id = ${appointment.id}`)[0]
        ?.status,
    ).toBe("cancelled");
    expect((await post("2027-01-05T10:00:00Z")).status).toBe(201);

    const late = await (await post("2027-01-05T11:00:00Z")).json();
    setClock(() => Date.parse("2027-01-05T11:00:00.001Z"));
    expect(
      (
        await cancel(
          new Request("http://localhost/cancel", { headers: await auth() }),
          {
            params: Promise.resolve({ id: late.id }),
          },
        )
      ).status,
    ).toBe(409);
    expect(
      (await database.client`select status, start_at from appointments where id = ${late.id}`)[0]
        ?.status,
    ).toBe("booked");
  });

  it("reschedules atomically and preserves the original slot on conflict", async () => {
    const first = await (await post("2027-01-05T10:00:00Z")).json();
    expect((await post("2027-01-05T11:00:00Z")).status).toBe(201);
    const moved = await PATCH(
      new Request("http://localhost/appointments", {
        method: "PATCH",
        headers: await auth(),
        body: JSON.stringify({ start: "2027-01-05T10:30:00Z" }),
      }),
      { params: Promise.resolve({ id: first.id }) },
    );
    expect(moved.status).toBe(200);
    const conflict = await PATCH(
      new Request("http://localhost/appointments", {
        method: "PATCH",
        headers: await auth(),
        body: JSON.stringify({ start: "2027-01-05T11:00:00Z" }),
      }),
      { params: Promise.resolve({ id: first.id }) },
    );
    expect(conflict.status).toBe(409);
    const row =
      (await database.client`select start_at, end_at, status from appointments where id = ${first.id}`)[0];
    expect(new Date(row?.start_at as string).toISOString()).toBe(
      "2027-01-05T10:30:00.000Z",
    );
    expect(row?.status).toBe("booked");
    expect((await post("2027-01-05T10:00:00Z")).status).toBe(201);
  });

  it("lets only one concurrent lifecycle write keep a contested slot", async () => {
    for (let attempt = 0; attempt < 10; attempt++) {
      await database.client`truncate appointments`;
      const first = await new PostgresAppointments(database).reserve(
        booking("noa"),
      );
      const results = await Promise.all([
        new PostgresAppointments(database).reschedule(
          first!.id,
          appointmentInterval(start + 30 * 60_000, 30),
        ),
        new PostgresAppointments(other).reserve(booking("noa", 30)),
      ]);
      const stored =
        await database.client`select id, start_at, status from appointments where status = 'booked'`;
      const moved = stored.filter(
        (row) =>
          new Date(row.start_at as string).toISOString() ===
          "2027-01-05T10:30:00.000Z",
      );
      expect(moved).toHaveLength(1);
      expect(stored.length === 1 || stored.length === 2).toBe(true);
      const original = stored.find((row) => row.id === first!.id);
      expect(
        new Date(original?.start_at as string).toISOString() ===
          "2027-01-05T10:00:00.000Z" ||
          new Date(original?.start_at as string).toISOString() ===
            "2027-01-05T10:30:00.000Z",
      ).toBe(true);
    }
  }, 60_000);

  it("resolves persisted identities and keeps ownerless rows staff-managed", async () => {
    const identity = new PostgresIdentity(database);
    expect(await identity.findByToken(await sessionToken("dana"))).toMatchObject({
      id: "dana",
      role: "customer",
    });
    expect(await identity.findByToken(await sessionToken("noa"))).toMatchObject({
      id: "noa-staff",
      role: "worker",
    });
    expect(await new PostgresAssignments(database).forIdentity("noa-staff")).toEqual([
      "noa",
    ]);
    expect(await identity.findByToken("missing")).toBeNull();

    const ownerless = await new PostgresAppointments(database).reserve(
      booking("noa", 0, 30, null),
    );
    expect(ownerless).toMatchObject({ ownerId: null });
    await migrate(database.db, { migrationsFolder });
    await seedBarbershop(database.client);
    expect(await new PostgresAppointments(database).get(ownerless!.id)).toMatchObject(
      { ownerId: null, start },
    );
    expect(
      (
        await getAppointment(
          new Request("http://localhost/api/appointments/" + ownerless!.id, {
            headers: await auth(),
          }),
          { params: Promise.resolve({ id: ownerless!.id }) },
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await getAppointment(
          new Request("http://localhost/api/appointments/" + ownerless!.id, {
            headers: { Authorization: "Bearer " + (await sessionToken("noa")) + "" },
          }),
          { params: Promise.resolve({ id: ownerless!.id }) },
        )
      ).status,
    ).toBe(200);
  });

  it("scopes customer and staff reads and leaves denied writes unchanged", async () => {
    const created = await post("2027-01-05T10:00:00Z");
    const appointment = await created.json();
    expect(appointment.ownerId).toBe("dana");
    const listed = await listAppointments(
      new Request("http://localhost/api/appointments", { headers: await auth() }),
    );
    expect(
      ((await listed.json()).appointments as { id: string }[]).map(
        (item) => item.id,
      ),
    ).toContain(appointment.id);
    expect(
      (
        await getAppointment(
          new Request("http://localhost/api/appointments/" + appointment.id, {
            headers: { Authorization: "Bearer " + (await sessionToken("yael")) + "" },
          }),
          { params: Promise.resolve({ id: appointment.id }) },
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await cancel(
          new Request("http://localhost/cancel", {
            headers: { Authorization: "Bearer " + (await sessionToken("omar")) + "" },
          }),
          { params: Promise.resolve({ id: appointment.id }) },
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await database.client`select status from appointments where id = ${appointment.id}`
      )[0]?.status,
    ).toBe("booked");
    const schedule = await listSchedule(
      new Request(
        "http://localhost/api/schedules/noa/appointments?from=2027-01-05&to=2027-01-05",
        { headers: { Authorization: "Bearer " + (await sessionToken("noa")) + "" } },
      ),
      { params: Promise.resolve({ workerId: "noa" }) },
    );
    expect(schedule.status).toBe(200);
    expect(
      ((await schedule.json()).appointments as { id: string }[]).map(
        (item) => item.id,
      ),
    ).toContain(appointment.id);
  });

  it("persists administrator catalog edits without rewriting appointments", async () => {
    const created = await post("2027-01-05T10:00:00Z");
    const appointment = await created.json();
    expect(
      (
        await updateService(
          new Request("http://localhost/api/services/cut", {
            method: "PATCH",
            headers: { Authorization: "Bearer " + (await sessionToken("noa")) + "" },
            body: JSON.stringify({ durationMinutes: 40 }),
          }),
          { params: Promise.resolve({ id: "cut" }) },
        )
      ).status,
    ).toBe(403);
    const updated = await updateService(
      new Request("http://localhost/api/services/cut", {
        method: "PATCH",
        headers: {
          Authorization: "Bearer " + (await sessionToken("admin")) + "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Haircut", durationMinutes: 40 }),
      }),
      { params: Promise.resolve({ id: "cut" }) },
    );
    expect(updated.status).toBe(200);
    const hours = await replaceHours(
      new Request("http://localhost/api/workers/noa/hours", {
        method: "PUT",
        headers: {
          Authorization: "Bearer " + (await sessionToken("admin")) + "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          hours: [{ weekday: 2, startMinute: 600, endMinute: 960 }],
        }),
      }),
      { params: Promise.resolve({ id: "noa" }) },
    );
    expect(hours.status).toBe(200);
    const row = (
      await database.client`select start_at, end_at, status from appointments where id = ${appointment.id}`
    )[0];
    expect(new Date(row?.start_at as string).toISOString()).toBe(
      "2027-01-05T10:00:00.000Z",
    );
    expect(new Date(row?.end_at as string).toISOString()).toBe(
      "2027-01-05T10:30:00.000Z",
    );
    expect(row?.status).toBe("booked");
  });

  it("keeps stored appointments when capability settings change", async () => {
    const created = await post("2027-01-05T11:00:00Z");
    const appointment = await created.json();
    const before = await countAppointments(database);
    const updated = await updateSettings(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: {
          Authorization: "Bearer " + (await sessionToken("admin")) + "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookingEnabled: false,
          cancellationEnabled: false,
        }),
      }),
    );
    expect(updated.status).toBe(200);
    expect(await countAppointments(database)).toBe(before);
    const stored = (
      await database.client`select status from appointments where id = ${appointment.id}`
    )[0];
    expect(stored?.status).toBe("booked");
    const tables = await database.client`
      select tablename from pg_tables
      where schemaname = 'public' and tablename = 'appointments'
    `;
    expect(tables).toHaveLength(1);
    const restored = await updateSettings(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: {
          Authorization: "Bearer " + (await sessionToken("admin")) + "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookingEnabled: true,
          cancellationEnabled: true,
          rescheduleEnabled: true,
          changeCutoffMinutes: 0,
          workerMode: "multiple",
        }),
      }),
    );
    expect(restored.status).toBe(200);
  });

  it("persists a verified guest booking", async () => {
    process.env.OTP_DELIVERY = "memory";
    const { POST: requestOtp } = await import("../../app/api/auth/otp/request/route");
    const { POST: verifyOtp } = await import("../../app/api/auth/otp/verify/route");
    const email = "db-guest-" + Date.now() + "@example.test";
    const requested = await requestOtp(
      new Request("http://localhost/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "email", value: email, purpose: "guest" }),
      }),
    );
    expect(requested.status).toBe(202);
    const otp = await requested.json();
    const verified = await verifyOtp(
      new Request("http://localhost/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "email",
          value: email,
          purpose: "guest",
          code: otp.otp,
        }),
      }),
    );
    expect(verified.status).toBe(200);
    const session = await verified.json();
    const created = await POST(
      new Request("http://localhost/api/appointments", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + session.token,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          start: "2027-01-05T10:00:00.000Z",
          serviceId: "cut",
          workerId: "noa",
        }),
      }),
    );
    expect(created.status).toBe(201);
    const appointment = await created.json();
    expect(appointment.ownerId).toBe(session.principal.id);
    expect(
      (
        await database.client`select owner_id, status from appointments where id = ${appointment.id}`
      )[0],
    ).toMatchObject({ owner_id: session.principal.id, status: "booked" });
  });
}
