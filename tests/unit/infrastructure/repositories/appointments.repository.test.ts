import { expect, it } from "vitest";
import { ConflictError } from "@/src/entities/errors/common";
import { appointmentInterval } from "@/src/entities/models/appointment";
import { AppointmentsRepository } from "@/src/infrastructure/repositories/appointments.repository";
import { AppointmentsRepositoryMock } from "@/src/infrastructure/repositories/appointments.repository.mock";

const start = Date.parse("2027-01-05T10:00:00.000Z");

it("creates, lists, updates, and deletes an appointment", async () => {
  const repository = new AppointmentsRepository();
  const created = await repository.create({
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
    status: "booked",
    createdAt: start,
    ...appointmentInterval(start, 30),
  });

  expect(await repository.getById(created.id)).toEqual(created);
  expect(await repository.listByWorkerId("noa")).toEqual([created]);
  expect(await repository.listByOwnerId("dana")).toEqual([created]);

  const updated = await repository.update(created.id, { ownerId: "other" });
  expect(updated).toEqual({ ...created, ownerId: "other" });
  expect(await repository.update("missing", { ownerId: "other" })).toBeNull();

  expect(await repository.delete(created.id)).toBe(true);
  expect(await repository.getById(created.id)).toBeNull();
});

it("rejects an overlapping create", async () => {
  const repository = new AppointmentsRepository();
  await repository.create({
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
    status: "booked",
    createdAt: start,
    ...appointmentInterval(start, 30),
  });

  await expect(
    repository.create({
      workerId: "noa",
      serviceId: "cut",
      ownerId: "other",
      status: "booked",
      createdAt: start,
      ...appointmentInterval(start, 30),
    }),
  ).rejects.toBeInstanceOf(ConflictError);
});

const repositories = [
  { name: "real repository", Repository: AppointmentsRepository },
  { name: "mock repository", Repository: AppointmentsRepositoryMock },
];

it.each(repositories)(
  "$name never changes a booking's timing or status through owner updates",
  async ({ Repository }) => {
    const repository = new Repository();
    const booking = {
      workerId: "noa",
      serviceId: "cut",
      ownerId: "dana",
      status: "booked" as const,
      createdAt: start,
      ...appointmentInterval(start, 30),
    };
    const created = await repository.create(booking);
    const otherInterval = appointmentInterval(booking.end, 30);
    await repository.create({ ...booking, ...otherInterval });

    const unexpectedFields = {
      ownerId: "other",
      status: "cancelled" as const,
      ...otherInterval,
    };
    expect(await repository.update(created.id, unexpectedFields)).toEqual({
      ...created,
      ownerId: "other",
    });
  },
);

it.each(repositories)(
  "$name guards cancellation and rescheduling against stale bookings and overlaps",
  async ({ Repository }) => {
    const repository = new Repository();
    const booking = {
      workerId: "noa",
      serviceId: "cut",
      ownerId: "dana",
      status: "booked" as const,
      createdAt: start,
      ...appointmentInterval(start, 30),
    };
    const created = await repository.create(booking);
    const occupied = appointmentInterval(booking.end, 30);
    await repository.create({ ...booking, ...occupied });
    expect(await repository.rescheduleIfAvailable(created, occupied)).toBe(
      "conflict",
    );

    await repository.update(created.id, { ownerId: "other" });
    const target = appointmentInterval(occupied.end, 30);
    expect(await repository.rescheduleIfAvailable(created, target)).toBe(
      "changed",
    );
    expect(await repository.cancelIfUnchanged(created)).toBe("changed");

    const transferred = { ...created, ownerId: "other" };
    const cancelled = { ...transferred, status: "cancelled" };
    expect(await repository.cancelIfUnchanged(transferred)).toEqual(cancelled);
    expect(await repository.rescheduleIfAvailable(transferred, target)).toBe(
      "changed",
    );
    expect(await repository.getById(created.id)).toEqual(cancelled);
  },
);
