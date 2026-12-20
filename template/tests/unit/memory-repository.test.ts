import { expect, it } from "vitest";
import { appointmentInterval } from "../../src/entities/models/appointment";
import { MemoryAppointments } from "../../src/infrastructure/repositories/appointments.repository";
import { MemoryCatalog } from "../../src/infrastructure/repositories/catalog.repository";
import { assertBookingContract } from "../repository-contract";

it("keeps the in-memory adapter on the shared booking contract", async () => {
  await assertBookingContract(new MemoryAppointments());
});

it("lets only one in-memory reservation win a concurrent overlap", async () => {
  const repository = new MemoryAppointments();
  const booking = {
    ...appointmentInterval(Date.parse("2027-01-05T10:00:00Z"), 30),
    workerId: "noa",
    serviceId: "cut",
  };
  const results = await Promise.all([
    repository.reserve(booking),
    repository.reserve(booking),
  ]);
  expect(results.filter(Boolean)).toHaveLength(1);
});

it("lets two workers keep the same start and preserves booked intervals after a duration change", async () => {
  const repository = new MemoryAppointments();
  const catalog = new MemoryCatalog();
  const interval = appointmentInterval(Date.parse("2027-01-05T10:00:00Z"), 30);
  const first = await repository.reserve({
    ...interval,
    workerId: "noa",
    serviceId: "cut",
  });
  const second = await repository.reserve({
    ...interval,
    workerId: "omar",
    serviceId: "cut",
  });
  expect(first).not.toBeNull();
  expect(second).not.toBeNull();
  expect(await catalog.updateServiceDuration("cut", 45)).toMatchObject({
    durationMinutes: 45,
  });
  expect(await repository.list("noa")).toEqual([
    expect.objectContaining({ start: interval.start, end: interval.end }),
  ]);
  await expect(catalog.updateServiceDuration("cut", 0)).rejects.toThrow(
    RangeError,
  );
});
