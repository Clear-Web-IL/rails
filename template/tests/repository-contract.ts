import { expect } from "vitest";
import type { AppointmentsRepository } from "../src/application/repositories/appointments.repository.interface";
import { appointmentInterval } from "../src/entities/models/appointment";

const start = Date.parse("2027-01-05T10:00:00Z");

function booking(workerId: string, offsetMinutes = 0, durationMinutes = 30) {
  return {
    ...appointmentInterval(start + offsetMinutes * 60_000, durationMinutes),
    workerId,
    serviceId: "cut",
  };
}

export async function assertBookingContract(
  repository: AppointmentsRepository,
) {
  const first = await repository.reserve(booking("noa"));
  expect(first).toMatchObject({
    id: expect.any(String),
    start,
    end: start + 30 * 60_000,
    workerId: "noa",
    serviceId: "cut",
  });
  expect(await repository.reserve(booking("noa"))).toBeNull();
  expect(await repository.reserve(booking("noa", 15))).toBeNull();
  expect(await repository.reserve(booking("noa", 30))).toMatchObject({
    start: start + 30 * 60_000,
  });
  expect(await repository.reserve(booking("omar"))).toMatchObject({
    workerId: "omar",
    start,
  });
  expect(await repository.list("noa")).toHaveLength(2);
  expect(await repository.list("omar")).toHaveLength(1);
  const cancelled = await repository.cancel(first!.id);
  expect(cancelled).toMatchObject({ id: first!.id, status: "cancelled" });
  expect(await repository.reserve(booking("noa"))).toMatchObject({
    workerId: "noa",
    start,
    status: "booked",
  });
  const movable = await repository.get(first!.id);
  expect(movable?.status).toBe("cancelled");
}
