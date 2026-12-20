import { expect, it } from "vitest";
import { appointmentInterval } from "../../src/entities/models/appointment";
import { MemoryAppointments } from "../../src/infrastructure/repositories/appointments.repository";
import { assertBookingContract } from "../repository-contract";

it("keeps the in-memory adapter on the shared booking contract", async () => {
  await assertBookingContract(new MemoryAppointments());
});

it("lets only one in-memory reservation win a concurrent overlap", async () => {
  const repository = new MemoryAppointments();
  const interval = appointmentInterval(Date.parse("2027-01-05T10:00:00Z"));
  const results = await Promise.all([
    repository.reserve(interval),
    repository.reserve(interval),
  ]);
  expect(results.filter(Boolean)).toHaveLength(1);
});
