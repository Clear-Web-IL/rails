import { afterEach, expect, it } from "vitest";
import { GET } from "../../app/api/availability/route";
import { POST as cancel } from "../../app/api/appointments/[id]/cancel/route";
import { PATCH } from "../../app/api/appointments/[id]/route";
import { POST } from "../../app/api/appointments/route";
import { compose, setClock } from "../../src/composition/container";
import { dana } from "../fakes";

const headers = {
  Authorization: "Bearer local-dana",
  "Content-Type": "application/json",
};
const post = (body: string) =>
  POST(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      body,
      headers,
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
    expect((await post(body)).status).toBe(400);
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
    new Request("http://localhost/cancel", { headers }),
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
    new Request("http://localhost/cancel", { headers }),
    {
      params: Promise.resolve({ id: appointment.id }),
    },
  );
  expect(again.status).toBe(409);

  const unknown = await cancel(
    new Request("http://localhost/cancel", { headers }),
    {
      params: Promise.resolve({ id: "00000000-0000-4000-8000-000000000000" }),
    },
  );
  expect(unknown.status).toBe(404);

  const lateBooking = await book("2027-01-07T11:00:00Z");
  const late = await lateBooking.json();
  setClock(() => Date.parse("2027-01-07T11:00:00Z") - 2 * 60 * 60_000 + 1);
  const rejected = await cancel(
    new Request("http://localhost/cancel", { headers }),
    {
      params: Promise.resolve({ id: late.id }),
    },
  );
  expect(rejected.status).toBe(409);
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
      headers,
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
      headers,
      body: JSON.stringify({ start: "2027-01-08T11:00:00Z" }),
    }),
    { params: Promise.resolve({ id: first.id }) },
  );
  expect(conflict.status).toBe(409);
  expect((await book("2027-01-08T10:30:00Z")).status).toBe(409);
  expect((await book(startAt)).status).toBe(201);
});
