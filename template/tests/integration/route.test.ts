import { it, expect } from "vitest";
import { POST } from "../../app/api/appointments/route";
import { compose } from "../../di/container";
const post = (body: string) =>
  POST(
    new Request("http://localhost/api/appointments", { method: "POST", body }),
  );
const book = (start: string) => post(JSON.stringify({ start }));
const start = "2027-01-05T10:00:00Z";

it("rejects bad inputs before reserving and compares instants across offsets", async () => {
  for (const body of [
    "{",
    "{}",
    '{"start":"2027-02-30T10:00:00Z"}',
    '{"start":"2027-01-05T10:00:00"}',
  ]) {
    expect((await post(body)).status).toBe(400);
  }
  const response = await book(start);
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({
    id: expect.any(String),
    end: "2027-01-05T10:30:00.000Z",
  });
  for (const time of [
    start,
    "2027-01-05T12:00:00+02:00",
    "2027-01-05T10:15:00Z",
  ])
    expect((await book(time)).status).toBe(409);
  expect((await book("2027-01-05T10:30:00Z")).status).toBe(201);
});
it("isolates schedules and accepts a replacement repository", async () => {
  await expect(compose().get("controller")({ start })).resolves.toHaveProperty(
    "id",
  );
  const fake = compose({
    reserve: async (interval) => ({ ...interval, id: "fake" }),
  });
  await expect(fake.get("controller")({ start })).resolves.toHaveProperty(
    "id",
    "fake",
  );
});
