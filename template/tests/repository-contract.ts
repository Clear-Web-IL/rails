import { expect } from "vitest";
import type { AppointmentsRepository } from "../src/application/repositories/appointments.repository.interface";
import { appointmentInterval } from "../src/entities/models/appointment";

const start = Date.parse("2027-01-05T10:00:00Z");

export async function assertBookingContract(
  repository: AppointmentsRepository,
) {
  const first = await repository.reserve(appointmentInterval(start));
  expect(first).toMatchObject({
    id: expect.any(String),
    start,
    end: start + 30 * 60_000,
  });
  expect(await repository.reserve(appointmentInterval(start))).toBeNull();
  expect(
    await repository.reserve(appointmentInterval(start + 15 * 60_000)),
  ).toBeNull();
  expect(
    await repository.reserve(appointmentInterval(start + 30 * 60_000)),
  ).toMatchObject({ start: start + 30 * 60_000 });
}
