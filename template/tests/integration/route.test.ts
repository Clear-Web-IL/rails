import { expect, it } from "vitest";
import { GET } from "../../app/api/availability/route";
import { POST } from "../../app/api/appointments/route";
import { compose } from "../../di/container";

const post = (body: string) =>
  POST(
    new Request("http://localhost/api/appointments", { method: "POST", body }),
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
  await expect(compose().get("controller")(booking)).resolves.toHaveProperty(
    "id",
  );
  const fake = compose({
    appointments: {
      reserve: async (interval) => ({ ...interval, id: "fake" }),
      list: async () => [],
    },
  });
  await expect(fake.get("controller")(booking)).resolves.toHaveProperty(
    "id",
    "fake",
  );
});
