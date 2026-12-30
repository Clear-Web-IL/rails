import { afterEach, expect, it } from "vitest";
import { GET } from "../../app/api/availability/route";
import { POST as cancel } from "../../app/api/appointments/[id]/cancel/route";
import { PATCH } from "../../app/api/appointments/[id]/route";
import { POST } from "../../app/api/appointments/route";
import { compose, setClock } from "@/src/composition/container";
import { dana } from "../fakes";
import { sessionToken } from "../session";

const headers = async () => ({
  Authorization: "Bearer " + (await sessionToken("dana")),
  "Content-Type": "application/json",
});
const post = async (body: string) =>
  POST(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      body,
      headers: await headers(),
    }),
  );
const book = (
  start: string,
  workerId = "noa",
  serviceId = "cut",
) => post(JSON.stringify({ start, workerId, serviceId }));
const availability = (query: string) =>
  GET(new Request("http://localhost/api/availability?" + query));
const start = "2027-01-05T10:00:00Z";
const booking = { start, workerId: "noa", serviceId: "cut" };

it("rejects bad inputs before reserving and compares instants across offsets", async () => {
  for (const body of [
    "{",
    "{}",
    '{"start":"2027-02-30T10:00:00Z","workerId":"noa","serviceId":"cut"}',
    '{"start":"2027-01-05T10:00:00","workerId":"noa","serviceId":"cut"}',
    '{"start":"2027-01-05T10:00:00Z"}',
  ]) {
    const rejected = await post(body);
    expect(rejected.status).toBe(400);
    expect(await rejected.json()).toMatchObject({ code: "invalid_booking" });
  }
  expect((await book(start, "missing")).status).toBe(400);
  expect((await book("2027-01-05T06:00:00Z")).status).toBe(400);
  const response = await book(start);
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({
    id: expect.any(String),
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
    end: "2027-01-05T10:30:00.000Z",
  });
  for (const time of [
    start,
    "2027-01-05T12:00:00+02:00",
    "2027-01-05T10:15:00Z",
  ])
    expect((await book(time)).status).toBe(409);
  expect((await book("2027-01-05T10:30:00Z")).status).toBe(201);
  expect((await book(start, "omar")).status).toBe(201);
  expect((await book(start, "omar", "style")).status).toBe(409);
});

it("returns availability that respects duration, hours, bookings and adjacency", async () => {
  const missing = await availability("serviceId=cut&workerId=noa");
  expect(missing.status).toBe(400);
  const unknown = await availability(
    "serviceId=missing&workerId=noa&date=2027-01-06",
  );
  expect(unknown.status).toBe(400);
  const invalidDate = await availability(
    "serviceId=cut&workerId=noa&date=2027-02-30",
  );
  expect(invalidDate.status).toBe(400);

  expect((await book("2027-01-06T10:00:00Z")).status).toBe(201);

  const noa = await availability(
    "serviceId=cut&workerId=noa&date=2027-01-06",
  );
  expect(noa.status).toBe(200);
  const noaSlots = (await noa.json()).slots as { start: string; end: string }[];
  const noaStarts = noaSlots.map((slot) => slot.start);
  expect(noaStarts).toContain("2027-01-06T07:00:00.000Z");
  expect(noaStarts).not.toContain("2027-01-06T10:00:00.000Z");
  expect(noaStarts).toContain("2027-01-06T10:30:00.000Z");
  expect(noaStarts.at(-1)).toBe("2027-01-06T14:30:00.000Z");

  const omar = await availability(
    "serviceId=cut&workerId=omar&date=2027-01-06",
  );
  const omarStarts = ((await omar.json()).slots as { start: string }[]).map(
    (slot) => slot.start,
  );
  expect(omarStarts).not.toContain("2027-01-06T07:00:00.000Z");
  expect(omarStarts).toContain("2027-01-06T09:00:00.000Z");

  const longer = await availability(
    "serviceId=style&workerId=noa&date=2027-01-06",
  );
  const longerSlots = (await longer.json()).slots as { end: string }[];
  expect(longerSlots.at(-1)?.end).toBe("2027-01-06T15:00:00.000Z");
});

it("isolates schedules and accepts a replacement repository", async () => {
  await expect(
    compose().get("controller")(dana, booking),
  ).resolves.toHaveProperty("id");
  const fake = compose({
    appointments: {
      reserve: async (interval) => ({
        ...interval,
        id: "fake",
        status: "booked" as const,
      }),
      list: async () => [],
      listOwned: async () => [],
      listAssigned: async () => [],
      listAll: async () => [],
      listSchedule: async () => [],
      get: async () => null,
      cancel: async () => null,
      reschedule: async () => null,
      transferOwner: async () => null,
    },
  });
  await expect(fake.get("controller")(dana, booking)).resolves.toHaveProperty(
    "id",
    "fake",
  );
});

afterEach(() => {
  setClock(Date.now);
});

it("cancels at the exact cutoff, frees the slot and rejects late or repeated changes", async () => {
  const startAt = "2027-01-07T10:00:00Z";
  const startMs = Date.parse(startAt);
  setClock(() => startMs - 2 * 60 * 60_000);
  const created = await book(startAt);
  expect(created.status).toBe(201);
  const appointment = await created.json();

  const cancelled = await cancel(
    new Request("http://localhost/cancel", { headers: await headers() }),
    {
      params: Promise.resolve({ id: appointment.id }),
    },
  );
  expect(cancelled.status).toBe(200);
  expect(await cancelled.json()).toMatchObject({
    id: appointment.id,
    status: "cancelled",
  });
  expect((await book(startAt)).status).toBe(201);

  const again = await cancel(
    new Request("http://localhost/cancel", { headers: await headers() }),
    {
      params: Promise.resolve({ id: appointment.id }),
    },
  );
  expect(again.status).toBe(409);

  const unknown = await cancel(
    new Request("http://localhost/cancel", { headers: await headers() }),
    {
      params: Promise.resolve({ id: "00000000-0000-4000-8000-000000000000" }),
    },
  );
  expect(unknown.status).toBe(404);

  const lateBooking = await book("2027-01-07T11:00:00Z");
  const late = await lateBooking.json();
  setClock(() => Date.parse("2027-01-07T11:00:00Z") + 1);
  const rejected = await cancel(
    new Request("http://localhost/cancel", { headers: await headers() }),
    {
      params: Promise.resolve({ id: late.id }),
    },
  );
  expect(rejected.status).toBe(409);
  setClock(() => Date.parse("2027-01-07T08:00:00Z"));
  expect((await book("2027-01-07T11:00:00Z")).status).toBe(409);
});

it("reschedules onto a free adjacent slot and keeps the original slot on conflict", async () => {
  const startAt = "2027-01-08T10:00:00Z";
  setClock(() => Date.parse(startAt) - 3 * 60 * 60_000);
  const first = await (await book(startAt)).json();
  expect((await book("2027-01-08T11:00:00Z")).status).toBe(201);

  const moved = await PATCH(
    new Request("http://localhost/appointments", {
      method: "PATCH",
      headers: await headers(),
      body: JSON.stringify({ start: "2027-01-08T10:30:00Z" }),
    }),
    { params: Promise.resolve({ id: first.id }) },
  );
  expect(moved.status).toBe(200);
  expect(await moved.json()).toMatchObject({
    start: "2027-01-08T10:30:00.000Z",
    end: "2027-01-08T11:00:00.000Z",
  });

  const conflict = await PATCH(
    new Request("http://localhost/appointments", {
      method: "PATCH",
      headers: await headers(),
      body: JSON.stringify({ start: "2027-01-08T11:00:00Z" }),
    }),
    { params: Promise.resolve({ id: first.id }) },
  );
  expect(conflict.status).toBe(409);
  expect((await book("2027-01-08T10:30:00Z")).status).toBe(409);
  expect((await book(startAt)).status).toBe(201);
});

it("moves an appointment onto the slots it previously blocked", async () => {
  setClock(() => Date.parse("2027-01-13T06:00:00Z"));
  const created = await book("2027-01-13T10:00:00Z");
  expect(created.status).toBe(201);
  const appointment = await created.json();
  const blocked = await availability(
    "serviceId=cut&workerId=noa&date=2027-01-13",
  );
  const blockedStarts = (
    (await blocked.json()).slots as { start: string }[]
  ).map((slot) => slot.start);
  expect(blockedStarts).not.toContain("2027-01-13T09:45:00.000Z");
  expect(blockedStarts).not.toContain("2027-01-13T10:15:00.000Z");

  const opened = await GET(
    new Request(
      "http://localhost/api/availability?serviceId=cut&workerId=noa&date=2027-01-13&excludeAppointmentId=" +
        appointment.id,
      { headers: await headers() },
    ),
  );
  const openedStarts = (
    (await opened.json()).slots as { start: string }[]
  ).map((slot) => slot.start);
  expect(openedStarts).toContain("2027-01-13T09:45:00.000Z");
  expect(openedStarts).toContain("2027-01-13T10:15:00.000Z");

  const moved = await PATCH(
    new Request("http://localhost/appointments", {
      method: "PATCH",
      headers: await headers(),
      body: JSON.stringify({ start: "2027-01-13T09:45:00.000Z" }),
    }),
    { params: Promise.resolve({ id: appointment.id }) },
  );
  expect(moved.status).toBe(200);

  expect((await book("2027-01-13T11:00:00Z")).status).toBe(201);
  const overlap = await PATCH(
    new Request("http://localhost/appointments", {
      method: "PATCH",
      headers: await headers(),
      body: JSON.stringify({ start: "2027-01-13T11:00:00.000Z" }),
    }),
    { params: Promise.resolve({ id: appointment.id }) },
  );
  expect(overlap.status).toBe(409);
});

it("rejects past booking and rescheduling and hides elapsed availability", async () => {
  const pastStart = "2027-01-05T10:00:00Z";
  const laterStart = "2027-01-05T12:00:00Z";
  setClock(() => Date.parse("2027-01-05T11:00:00Z"));

  const past = await book(pastStart);
  expect(past.status).toBe(400);
  expect(await past.json()).toEqual({
    error: "That time has already passed.",
    code: "past_start",
  });

  const slots = await availability(
    "serviceId=cut&workerId=noa&date=2027-01-05",
  );
  expect(slots.status).toBe(200);
  const starts = ((await slots.json()).slots as { start: string }[]).map(
    (slot) => slot.start,
  );
  expect(starts).not.toContain("2027-01-05T07:00:00.000Z");
  expect(starts).not.toContain("2027-01-05T10:00:00.000Z");
  expect(starts).toContain("2027-01-05T11:00:00.000Z");

  const previousDay = await availability(
    "serviceId=cut&workerId=noa&date=2027-01-04",
  );
  expect(previousDay.status).toBe(200);
  expect((await previousDay.json()).slots).toEqual([]);

  setClock(() => Date.parse(laterStart) - 3 * 60 * 60_000);
  const created = await book(laterStart);
  expect(created.status).toBe(201);
  const appointment = await created.json();

  setClock(() => Date.parse("2027-01-05T09:30:00Z"));
  const moved = await PATCH(
    new Request("http://localhost/appointments", {
      method: "PATCH",
      headers: await headers(),
      body: JSON.stringify({ start: "2027-01-05T09:00:00Z" }),
    }),
    { params: Promise.resolve({ id: appointment.id }) },
  );
  expect(moved.status).toBe(400);
  expect(await moved.json()).toEqual({
    error: "That time has already passed.",
    code: "past_start",
  });
  const stored = await book(laterStart);
  expect(stored.status).toBe(409);
});

it("rejects rescheduling a cancelled appointment", async () => {
  const startAt = "2027-01-09T10:00:00Z";
  setClock(() => Date.parse(startAt) - 3 * 60 * 60_000);
  const created = await (await book(startAt)).json();
  const cancelled = await cancel(
    new Request("http://localhost/cancel", { headers: await headers() }),
    { params: Promise.resolve({ id: created.id }) },
  );
  expect(cancelled.status).toBe(200);

  const moved = await PATCH(
    new Request("http://localhost/appointments", {
      method: "PATCH",
      headers: await headers(),
      body: JSON.stringify({ start: "2027-01-09T10:30:00Z" }),
    }),
    { params: Promise.resolve({ id: created.id }) },
  );
  expect(moved.status).toBe(409);
  expect((await book(startAt)).status).toBe(201);
});
