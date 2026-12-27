import { expect, it } from "vitest";
import { appointmentInterval } from "@/src/modules/appointment-management/entities/appointment";
import { MemoryAppointments } from "@/src/modules/appointment-management/infrastructure/memory-appointments.repository";
import { MemoryIdentity } from "@/src/modules/authentication/infrastructure/memory-identity.repository";
import { MemoryServices } from "@/src/modules/service-management/infrastructure/memory-service.repository";
import { MemoryAssignments } from "@/src/modules/worker-management/infrastructure/memory-assignment.repository";
import { MemoryWorkers } from "@/src/modules/worker-management/infrastructure/memory-worker.repository";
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
    ownerId: "dana",
  };
  const results = await Promise.all([
    repository.reserve(booking),
    repository.reserve(booking),
  ]);
  expect(results.filter(Boolean)).toHaveLength(1);
});

it("lets two workers keep the same start and preserves booked intervals after a duration change", async () => {
  const repository = new MemoryAppointments();
  const catalog = new MemoryServices();
  const interval = appointmentInterval(Date.parse("2027-01-05T10:00:00Z"), 30);
  const first = await repository.reserve({
    ...interval,
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
  });
  const second = await repository.reserve({
    ...interval,
    workerId: "omar",
    serviceId: "cut",
    ownerId: "yael",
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

it("releases a cancelled slot and keeps the original interval after a conflicting move", async () => {
  const repository = new MemoryAppointments();
  const first = await repository.reserve({
    ...appointmentInterval(Date.parse("2027-01-05T10:00:00Z"), 30),
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
  });
  const second = await repository.reserve({
    ...appointmentInterval(Date.parse("2027-01-05T11:00:00Z"), 30),
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
  });
  expect(first && second).toBeTruthy();
  expect(
    await repository.reschedule(
      first!.id,
      appointmentInterval(Date.parse("2027-01-05T11:00:00Z"), 30),
    ),
  ).toBeNull();
  expect(await repository.get(first!.id)).toMatchObject({
    start: Date.parse("2027-01-05T10:00:00Z"),
  });
  expect(await repository.cancel(first!.id)).toMatchObject({
    status: "cancelled",
  });
  expect(
    await repository.reserve({
      ...appointmentInterval(Date.parse("2027-01-05T10:00:00Z"), 30),
      workerId: "noa",
      serviceId: "cut",
      ownerId: "dana",
    }),
  ).not.toBeNull();
});

it("resolves seeded local identities and lists public catalog fields", async () => {
  const identity = new MemoryIdentity();
  expect(
    await identity.findByToken(
      await identity.createSession("dana", Number.MAX_SAFE_INTEGER),
    ),
  ).toMatchObject({
    id: "dana",
    role: "customer",
  });
  expect(
    await identity.findByToken(
      await identity.createSession("noa-staff", Number.MAX_SAFE_INTEGER),
    ),
  ).toMatchObject({
    id: "noa-staff",
    role: "worker",
  });
  expect(await new MemoryAssignments().forIdentity("noa-staff")).toEqual(["noa"]);
  expect(await identity.findByToken("missing")).toBeNull();
  const catalog = new MemoryServices();
  expect(await catalog.listServices()).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: "cut", durationMinutes: 30 }),
    ]),
  );
  expect(await new MemoryWorkers().listWorkers()).toEqual(
    expect.arrayContaining([expect.objectContaining({ id: "noa", name: "Noa" })]),
  );
});
