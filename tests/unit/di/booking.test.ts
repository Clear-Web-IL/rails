import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { getInjection } from "@/di/container";
import { TransactionConflictError } from "@/src/application/services/unit-of-work.service.interface";
import { ConflictError } from "@/src/entities/errors/common";
import type { Principal } from "@/src/entities/models/principal";

let dana: Principal;
let lee: Principal;
const now = Date.parse("2027-01-05T06:00:00Z");
const cutAtNine = {
  workerId: "noa",
  serviceId: "cut",
  start: Date.parse("2027-01-05T07:00:00Z"),
};

async function createCustomer(name: string): Promise<Principal> {
  const { id, roles, guest } = await getInjection("IAccountsRepository").create({
    displayName: name,
    email: `${name}@example.test`,
    phone: "",
    roles: ["customer"],
    passwordHash: "fixture",
    guest: false,
    createdAt: now,
  });
  return { id, roles, guest, workerIds: [] };
}

beforeAll(async () => {
  dana = await createCustomer("dana");
  lee = await createCustomer("lee");
});

beforeEach(() => {
  vi.spyOn(Date, "now").mockReturnValue(now);
});

afterEach(async () => {
  vi.restoreAllMocks();
  const appointments = getInjection("IAppointmentsRepository");
  for (const appointment of await appointments.list()) {
    await appointments.delete(appointment.id);
  }
});

it("commits parallel bookings for different customers, workers and slots", async () => {
  const book = getInjection("ICreateAppointmentUseCase");
  const otherSlot = {
    workerId: "omar",
    serviceId: "cut",
    start: Date.parse("2027-01-05T09:00:00Z"),
  };
  const [first, second] = await Promise.all([
    book(dana, cutAtNine),
    book(lee, otherSlot),
  ]);

  expect(first).toMatchObject({ ...cutAtNine, ownerId: dana.id });
  expect(second).toMatchObject({ ...otherSlot, ownerId: lee.id });
  expect(await getInjection("IAppointmentsRepository").list()).toEqual([
    first,
    second,
  ]);
});

it("commits only one of two overlapping bookings and does not retry the business conflict", async () => {
  const book = getInjection("ICreateAppointmentUseCase");
  const run = vi.spyOn(getInjection("IUnitOfWork"), "run");
  const results = await Promise.allSettled([
    book(dana, {
      ...cutAtNine,
      start: Date.parse("2027-01-05T09:00:00Z"),
    }),
    book(lee, {
      workerId: "noa",
      serviceId: "style",
      start: Date.parse("2027-01-05T08:30:00Z"),
    }),
  ]);

  const persisted = await getInjection("IAppointmentsRepository").list();
  expect(persisted).toHaveLength(1);
  expect(results).toContainEqual({ status: "fulfilled", value: persisted[0] });
  const loser = results.find((result) => result.status === "rejected");
  expect(loser?.reason).toBeInstanceOf(ConflictError);
  expect(loser?.reason).not.toBeInstanceOf(TransactionConflictError);
  expect(loser?.reason).toHaveProperty("message", "That time is no longer available");
  expect(run).toHaveBeenCalledTimes(3);
});

it("stops retrying creation after two transaction conflicts are retried", async () => {
  const conflict = new TransactionConflictError();
  const run = vi.spyOn(getInjection("IUnitOfWork"), "run").mockRejectedValue(conflict);

  await expect(getInjection("ICreateAppointmentUseCase")(dana, cutAtNine)).rejects.toBe(
    conflict,
  );
  expect(run).toHaveBeenCalledTimes(3);
});

it.each(["cancel", "reschedule"] as const)(
  "does not retry a stale %s after the other change commits",
  async (stale) => {
    const appointments = getInjection("IAppointmentsRepository");
    const booked = await getInjection("ICreateAppointmentUseCase")(dana, cutAtNine);
    const cancel = () => getInjection("ICancelAppointmentUseCase")(dana, booked.id);
    const reschedule = () =>
      getInjection("IRescheduleAppointmentUseCase")(dana, booked.id, {
        start: Date.parse("2027-01-05T08:00:00Z"),
      });
    const run = vi.spyOn(getInjection("IUnitOfWork"), "run");
    const read = appointments.getById.bind(appointments);
    const paused = Promise.withResolvers<void>();
    const resume = Promise.withResolvers<void>();
    vi.spyOn(appointments, "getById").mockImplementationOnce(async (id) => {
      const snapshot = await read(id);
      paused.resolve();
      await resume.promise;
      return snapshot;
    });

    const [loser, winner] = await Promise.allSettled([
      stale === "cancel" ? cancel() : reschedule(),
      paused.promise
        .then(stale === "cancel" ? reschedule : cancel)
        .finally(resume.resolve),
    ]);

    expect(loser).toEqual({
      status: "rejected",
      reason: expect.any(TransactionConflictError),
    });
    expect(winner).toEqual({ status: "fulfilled", value: await read(booked.id) });
    expect(run).toHaveBeenCalledTimes(2);
  },
);
