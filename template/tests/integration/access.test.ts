import { sessionToken } from "../session";
import { afterEach, expect, it } from "vitest";
import { GET as availability } from "../../app/api/availability/route";
import { GET as listAppointments, POST as book } from "../../app/api/appointments/route";
import { GET as getAppointment, PATCH as reschedule } from "../../app/api/appointments/[id]/route";
import { POST as cancel } from "../../app/api/appointments/[id]/cancel/route";
import { GET as listServices } from "../../app/api/services/route";
import { PATCH as updateService } from "../../app/api/services/[id]/route";
import { GET as listWorkers } from "../../app/api/workers/route";
import { PATCH as updateWorker } from "../../app/api/workers/[id]/route";
import { PUT as replaceHours } from "../../app/api/workers/[id]/hours/route";
import { GET as listSchedule } from "../../app/api/schedules/[workerId]/appointments/route";
import { GET as session } from "../../app/api/session/route";
import { GET as readSettings, PATCH as updateSettings } from "../../app/api/settings/route";
import { setClock } from "@/src/composition/container";

const json = (token?: string) => ({
  ...(token ? { Authorization: "Bearer " + token } : {}),
  "Content-Type": "application/json",
});

const create = (token: string | undefined, start: string, workerId = "noa") =>
  book(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      headers: json(token),
      body: JSON.stringify({ start, workerId, serviceId: "cut" }),
    }),
  );

afterEach(() => {
  setClock(Date.now);
});

it("keeps catalog and availability public and rejects missing credentials on protected operations", async () => {
  const services = await listServices();
  expect(services.status).toBe(200);
  expect(await services.json()).toMatchObject({
    timeZone: "Asia/Jerusalem",
    services: expect.arrayContaining([
      expect.objectContaining({
        id: "cut",
        name: "Cut",
        names: { en: "Cut", he: "תספורת" },
        durationMinutes: 30,
      }),
    ]),
  });
  expect((await session(new Request("http://localhost/api/session"))).status).toBe(
    401,
  );
  const signedIn = await session(
    new Request("http://localhost/api/session", {
      headers: json(await sessionToken("dana")),
    }),
  );
  expect(signedIn.status).toBe(200);
  expect(await signedIn.json()).toEqual({
    id: "dana",
    role: "customer",
    guest: false,
    workerIds: [],
  });
  const workers = await listWorkers();
  expect(workers.status).toBe(200);
  expect(await workers.json()).toMatchObject({
    workers: expect.arrayContaining([
      expect.objectContaining({
        id: "noa",
        name: "Noa",
        names: { en: "Noa", he: "נועה" },
      }),
    ]),
  });
  expect(
    (
      await availability(
        new Request(
          "http://localhost/api/availability?serviceId=cut&workerId=noa&date=2027-01-12",
        ),
      )
    ).status,
  ).toBe(200);

  expect((await create(undefined, "2027-01-12T10:00:00Z")).status).toBe(401);
  expect(
    (
      await listAppointments(
        new Request("http://localhost/api/appointments"),
      )
    ).status,
  ).toBe(401);
  expect((await create("wrong-token", "2027-01-12T10:00:00Z")).status).toBe(401);
});

it("lets a customer manage only owned appointments and hides other records", async () => {
  setClock(() => Date.parse("2027-01-13T07:00:00Z"));
  const created = await create(await sessionToken("dana"), "2027-01-13T10:00:00Z");
  expect(created.status).toBe(201);
  const appointment = await created.json();
  expect(appointment.ownerId).toBe("dana");

  const mine = await listAppointments(
    new Request("http://localhost/api/appointments", {
      headers: json(await sessionToken("dana")),
    }),
  );
  expect(mine.status).toBe(200);
  expect(
    ((await mine.json()).appointments as { id: string }[]).map((item) => item.id),
  ).toContain(appointment.id);

  const otherList = await listAppointments(
    new Request("http://localhost/api/appointments", {
      headers: json(await sessionToken("yael")),
    }),
  );
  expect(
    ((await otherList.json()).appointments as { id: string }[]).map(
      (item) => item.id,
    ),
  ).not.toContain(appointment.id);

  expect(
    (
      await getAppointment(
        new Request("http://localhost/api/appointments/" + appointment.id, {
          headers: json(await sessionToken("yael")),
        }),
        { params: Promise.resolve({ id: appointment.id }) },
      )
    ).status,
  ).toBe(404);
  expect(
    (
      await cancel(
        new Request("http://localhost/cancel", { headers: json(await sessionToken("yael")) }),
        { params: Promise.resolve({ id: appointment.id }) },
      )
    ).status,
  ).toBe(404);
  expect(
    (
      await getAppointment(
        new Request("http://localhost/api/appointments/" + appointment.id, {
          headers: json(await sessionToken("dana")),
        }),
        { params: Promise.resolve({ id: appointment.id }) },
      )
    ).status,
  ).toBe(200);
});

it("scopes staff schedules and denies cross-worker management", async () => {
  setClock(() => Date.parse("2027-01-14T07:00:00Z"));
  const created = await create(await sessionToken("dana"), "2027-01-14T10:00:00Z", "noa");
  const appointment = await created.json();

  const own = await listSchedule(
    new Request(
      "http://localhost/api/schedules/noa/appointments?from=2027-01-14&to=2027-01-14",
      { headers: json(await sessionToken("noa")) },
    ),
    { params: Promise.resolve({ workerId: "noa" }) },
  );
  expect(own.status).toBe(200);
  const rows = (await own.json()).appointments as {
    id: string;
    start: string;
  }[];
  expect(rows.map((row) => row.id)).toContain(appointment.id);
  expect(rows.map((row) => row.start)).toEqual(
    [...rows.map((row) => row.start)].sort(),
  );

  expect(
    (
      await listSchedule(
        new Request(
          "http://localhost/api/schedules/noa/appointments?from=2027-01-14&to=2027-01-14",
          { headers: json(await sessionToken("omar")) },
        ),
        { params: Promise.resolve({ workerId: "noa" }) },
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await listSchedule(
        new Request(
          "http://localhost/api/schedules/noa/appointments?from=2027-01-14&to=2027-01-14",
          { headers: json(await sessionToken("dana")) },
        ),
        { params: Promise.resolve({ workerId: "noa" }) },
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await cancel(
        new Request("http://localhost/cancel", { headers: json(await sessionToken("omar")) }),
        { params: Promise.resolve({ id: appointment.id }) },
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await getAppointment(
        new Request("http://localhost/api/appointments/" + appointment.id, {
          headers: json(await sessionToken("dana")),
        }),
        { params: Promise.resolve({ id: appointment.id }) },
      )
    ).status,
  ).toBe(200);
});

it("lets an administrator manage catalog settings without rewriting stored intervals", async () => {
  setClock(() => Date.parse("2027-01-15T07:00:00Z"));
  const created = await create(await sessionToken("dana"), "2027-01-15T10:00:00Z");
  const appointment = await created.json();

  expect(
    (
      await updateService(
        new Request("http://localhost/api/services/cut", {
          method: "PATCH",
          headers: json(await sessionToken("dana")),
          body: JSON.stringify({ durationMinutes: 40 }),
        }),
        { params: Promise.resolve({ id: "cut" }) },
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await updateService(
        new Request("http://localhost/api/services/cut", {
          method: "PATCH",
          headers: json(await sessionToken("noa")),
          body: JSON.stringify({ name: "Haircut" }),
        }),
        { params: Promise.resolve({ id: "cut" }) },
      )
    ).status,
  ).toBe(403);
  expect(
    (
      await updateService(
        new Request("http://localhost/api/services/cut", {
          method: "PATCH",
          headers: json(),
          body: JSON.stringify({ name: "Haircut" }),
        }),
        { params: Promise.resolve({ id: "cut" }) },
      )
    ).status,
  ).toBe(401);

  const renamed = await updateService(
    new Request("http://localhost/api/services/cut", {
      method: "PATCH",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({ name: "Haircut", durationMinutes: 40 }),
    }),
    { params: Promise.resolve({ id: "cut" }) },
  );
  expect(renamed.status).toBe(200);
  expect(await renamed.json()).toMatchObject({
    id: "cut",
    name: "Haircut",
    names: { en: "Haircut", he: "תספורת" },
    durationMinutes: 40,
  });
  const hebrew = await updateService(
    new Request("http://localhost/api/services/cut", {
      method: "PATCH",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({ names: { he: "גזירה" } }),
    }),
    { params: Promise.resolve({ id: "cut" }) },
  );
  expect(hebrew.status).toBe(200);
  expect(await hebrew.json()).toMatchObject({
    id: "cut",
    name: "Haircut",
    names: { en: "Haircut", he: "גזירה" },
    durationMinutes: 40,
  });
  expect(
    (
      await updateService(
        new Request("http://localhost/api/services/cut", {
          method: "PATCH",
          headers: json(await sessionToken("admin")),
          body: JSON.stringify({ durationMinutes: 0 }),
        }),
        { params: Promise.resolve({ id: "cut" }) },
      )
    ).status,
  ).toBe(400);

  const hours = await replaceHours(
    new Request("http://localhost/api/workers/noa/hours", {
      method: "PUT",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({
        hours: [{ weekday: 2, startMinute: 10 * 60, endMinute: 16 * 60 }],
      }),
    }),
    { params: Promise.resolve({ id: "noa" }) },
  );
  expect(hours.status).toBe(200);
  expect(
    (
      await updateWorker(
        new Request("http://localhost/api/workers/noa", {
          method: "PATCH",
          headers: json(await sessionToken("dana")),
          body: JSON.stringify({ names: { he: "נעה" } }),
        }),
        { params: Promise.resolve({ id: "noa" }) },
      )
    ).status,
  ).toBe(403);
  const renamedWorker = await updateWorker(
    new Request("http://localhost/api/workers/noa", {
      method: "PATCH",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({ names: { he: "נעה" } }),
    }),
    { params: Promise.resolve({ id: "noa" }) },
  );
  expect(renamedWorker.status).toBe(200);
  expect(await renamedWorker.json()).toMatchObject({
    id: "noa",
    name: "Noa",
    names: { en: "Noa", he: "נעה" },
  });
  await updateWorker(
    new Request("http://localhost/api/workers/noa", {
      method: "PATCH",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({ names: { en: "Noa", he: "נועה" } }),
    }),
    { params: Promise.resolve({ id: "noa" }) },
  );
  expect(
    (
      await replaceHours(
        new Request("http://localhost/api/workers/noa/hours", {
          method: "PUT",
          headers: json(await sessionToken("admin")),
          body: JSON.stringify({
            hours: [{ weekday: 2, startMinute: 16 * 60, endMinute: 10 * 60 }],
          }),
        }),
        { params: Promise.resolve({ id: "noa" }) },
      )
    ).status,
  ).toBe(400);

  const stored = await getAppointment(
    new Request("http://localhost/api/appointments/" + appointment.id, {
      headers: json(await sessionToken("admin")),
    }),
    { params: Promise.resolve({ id: appointment.id }) },
  );
  expect(await stored.json()).toMatchObject({
    start: "2027-01-15T10:00:00.000Z",
    end: "2027-01-15T10:30:00.000Z",
    status: "booked",
  });

  const slots = await availability(
    new Request(
      "http://localhost/api/availability?serviceId=cut&workerId=noa&date=2027-01-19",
    ),
  );
  const starts = ((await slots.json()).slots as { start: string }[]).map(
    (slot) => slot.start,
  );
  expect(starts).not.toContain("2027-01-19T07:00:00.000Z");
  expect(starts).toContain("2027-01-19T08:00:00.000Z");

  await updateService(
    new Request("http://localhost/api/services/cut", {
      method: "PATCH",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({
        name: "Cut",
        names: { en: "Cut", he: "תספורת" },
        durationMinutes: 30,
      }),
    }),
    { params: Promise.resolve({ id: "cut" }) },
  );
  await replaceHours(
    new Request("http://localhost/api/workers/noa/hours", {
      method: "PUT",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({
        hours: [2, 3, 4, 5, 6].map((weekday) => ({
          weekday,
          startMinute: 9 * 60,
          endMinute: 17 * 60,
        })),
      }),
    }),
    { params: Promise.resolve({ id: "noa" }) },
  );
});

it("lets assigned staff cancel within the same cutoff and leaves denied writes unchanged", async () => {
  setClock(() => Date.parse("2027-01-16T07:00:00Z"));
  const created = await create(await sessionToken("yael"), "2027-01-16T10:00:00Z");
  const appointment = await created.json();
  expect(
    (
      await reschedule(
        new Request("http://localhost/appointments", {
          method: "PATCH",
          headers: json(await sessionToken("omar")),
          body: JSON.stringify({ start: "2027-01-16T11:00:00Z" }),
        }),
        { params: Promise.resolve({ id: appointment.id }) },
      )
    ).status,
  ).toBe(403);
  const cancelled = await cancel(
    new Request("http://localhost/cancel", { headers: json(await sessionToken("noa")) }),
    { params: Promise.resolve({ id: appointment.id }) },
  );
  expect(cancelled.status).toBe(200);
  expect(await cancelled.json()).toMatchObject({ status: "cancelled" });
});

it("keeps capability settings public to read and administrator-only to change", async () => {
  const listed = await readSettings();
  expect(listed.status).toBe(200);
  expect(await listed.json()).toMatchObject({
    bookingEnabled: true,
    cancellationEnabled: true,
    workerMode: "multiple",
  });
  expect(
    (
      await updateSettings(
        new Request("http://localhost/api/settings", {
          method: "PATCH",
          headers: json(),
          body: JSON.stringify({ cancellationEnabled: false }),
        }),
      )
    ).status,
  ).toBe(401);
  expect(
    (
      await updateSettings(
        new Request("http://localhost/api/settings", {
          method: "PATCH",
          headers: json(await sessionToken("dana")),
          body: JSON.stringify({ cancellationEnabled: false }),
        }),
      )
    ).status,
  ).toBe(403);
});
