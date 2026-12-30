import { expect, it, vi } from "vitest";
import { cancelAppointmentUseCase } from "@/src/application/use-cases/appointments/cancel-appointment.use-case";
import { createAppointmentUseCase } from "@/src/application/use-cases/appointments/create-appointment.use-case";
import { getAppointmentUseCase } from "@/src/application/use-cases/appointments/get-appointment.use-case";
import { getAvailabilityUseCase } from "@/src/application/use-cases/appointments/get-availability.use-case";
import { listAppointmentsUseCase } from "@/src/application/use-cases/appointments/list-appointments.use-case";
import { rescheduleAppointmentUseCase } from "@/src/application/use-cases/appointments/reschedule-appointment.use-case";
import {
  BookingRuleError,
  ConflictError,
  InputParseError,
} from "@/src/entities/errors/common";
import { appointmentInterval } from "@/src/entities/models/appointment";
import type { Principal } from "@/src/entities/models/principal";
import { epochFromZonedDateAndMinute } from "@/src/entities/models/zoned-time";
import { AccountsRepositoryMock } from "@/src/infrastructure/repositories/accounts.repository.mock";
import { AppointmentsRepositoryMock } from "@/src/infrastructure/repositories/appointments.repository.mock";
import { ServicesRepositoryMock } from "@/src/infrastructure/repositories/services.repository.mock";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";

const customer: Principal = {
  id: "dana",
  roles: ["customer"],
  workerIds: [],
  guest: false,
};

const danaAccount = {
  id: "dana",
  email: "dana@example.test",
  phone: "",
  displayName: "Dana",
  passwordHash: "hashed:password1",
  guest: false,
  roles: ["customer"] as ["customer"],
  createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
};

function availability(settings = new SettingsRepositoryMock()) {
  return getAvailabilityUseCase(
    new WorkersRepositoryMock(),
    new ServicesRepositoryMock(),
    new AppointmentsRepositoryMock(),
    settings,
    new ClockServiceMock(Date.parse("2027-01-05T06:00:00.000Z")),
  );
}

it("lists open slots for a worker who offers the service", async () => {
  const slots = await availability()({
    workerId: "noa",
    serviceId: "cut",
    date: "2027-01-05",
  });

  expect(slots[0]).toEqual(
    appointmentInterval(
      epochFromZonedDateAndMinute("2027-01-05", 9 * 60, "Asia/Jerusalem"),
      30,
    ),
  );
});

it("rejects availability when the worker does not offer the service", async () => {
  await expect(
    availability()({
      workerId: "omar",
      serviceId: "style",
      date: "2027-01-05",
    }),
  ).rejects.toBeInstanceOf(BookingRuleError);
});

it("rejects availability when booking is disabled or the date is invalid", async () => {
  const settings = new SettingsRepositoryMock();
  await settings.update({ bookingEnabled: false });
  await expect(
    availability(settings)({
      workerId: "noa",
      serviceId: "cut",
      date: "2027-01-05",
    }),
  ).rejects.toBeInstanceOf(BookingRuleError);

  await expect(
    availability()({
      workerId: "noa",
      serviceId: "cut",
      date: "05-01-2027",
    }),
  ).rejects.toBeInstanceOf(BookingRuleError);
});

it("books, lists, reschedules, and cancels an appointment", async () => {
  const appointments = new AppointmentsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const services = new ServicesRepositoryMock();
  const settings = new SettingsRepositoryMock();
  const accounts = new AccountsRepositoryMock([danaAccount]);
  const clock = new ClockServiceMock(Date.parse("2027-01-05T06:00:00.000Z"));
  const start = epochFromZonedDateAndMinute(
    "2027-01-05",
    9 * 60,
    "Asia/Jerusalem",
  );

  const created = await createAppointmentUseCase(
    workers,
    services,
    appointments,
    settings,
    accounts,
    clock,
  )(customer, { start, workerId: "noa", serviceId: "cut" });

  expect(created.ownerId).toBe("dana");
  expect(await getAppointmentUseCase(appointments)(customer, created.id)).toEqual(
    created,
  );
  expect(await listAppointmentsUseCase(appointments)(customer)).toEqual([
    created,
  ]);

  const moved = await rescheduleAppointmentUseCase(
    appointments,
    workers,
    services,
    settings,
    clock,
  )(customer, created.id, {
    start: epochFromZonedDateAndMinute("2027-01-05", 10 * 60, "Asia/Jerusalem"),
  });
  expect(moved.start).toBeGreaterThan(created.start);

  await expect(
    createAppointmentUseCase(
      workers,
      services,
      appointments,
      settings,
      accounts,
      clock,
    )(customer, {
      start: moved.start,
      workerId: "noa",
      serviceId: "cut",
    }),
  ).rejects.toBeInstanceOf(ConflictError);

  await expect(
    createAppointmentUseCase(
      workers,
      services,
      appointments,
      settings,
      accounts,
      clock,
    )(customer, {
      start: epochFromZonedDateAndMinute(
        "2027-01-05",
        18 * 60,
        "Asia/Jerusalem",
      ),
      workerId: "noa",
      serviceId: "cut",
    }),
  ).rejects.toBeInstanceOf(ConflictError);

  expect(
    (
      await cancelAppointmentUseCase(appointments, settings, clock)(
        customer,
        created.id,
      )
    ).status,
  ).toBe("cancelled");
});

function appointmentChanges() {
  const appointments = new AppointmentsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const services = new ServicesRepositoryMock();
  const settings = new SettingsRepositoryMock();
  const clock = new ClockServiceMock(Date.parse("2027-01-05T06:00:00Z"));
  const create = () =>
    appointments.create({
      workerId: "noa",
      serviceId: "cut",
      ownerId: "dana",
      status: "booked",
      createdAt: clock.now(),
      ...appointmentInterval(Date.parse("2027-01-05T07:00:00Z"), 30),
    });
  return {
    appointments,
    workers,
    settings,
    book: createAppointmentUseCase(
      workers,
      services,
      appointments,
      settings,
      new AccountsRepositoryMock([danaAccount]),
      clock,
    ),
    create,
    cancel: cancelAppointmentUseCase(appointments, settings, clock),
    reschedule: rescheduleAppointmentUseCase(
      appointments,
      workers,
      services,
      settings,
      clock,
    ),
  };
}

it("uses the only worker when a single-worker booking omits the worker ID", async () => {
  const { book, workers, settings } = appointmentChanges();
  await workers.delete("omar");
  await settings.update({ workerMode: "single" });
  const input = {
    start: Date.parse("2027-01-05T07:00:00Z"),
    serviceId: "cut",
  };

  await expect(book(customer, { ...input, workerId: "omar" })).rejects.toThrow(
    "This business has one worker",
  );
  await expect(book(customer, input)).resolves.toMatchObject({ workerId: "noa" });
});

it("requires a worker ID in multiple-worker mode", async () => {
  const { book } = appointmentChanges();
  await expect(
    book(customer, { start: Date.parse("2027-01-05T07:00:00Z"), serviceId: "cut" }),
  ).rejects.toThrow("Worker is required");
});

it.each([8.64e15 + 1, -8.64e15 - 1, Infinity, NaN, 8.64e15])(
  "rejects an invalid booking interval starting at %s without writing",
  async (start) => {
    const { appointments, book, create, reschedule } = appointmentChanges();
    const existing = await create();
    await expect(
      book(customer, { start, workerId: "noa", serviceId: "cut" }),
    ).rejects.toBeInstanceOf(InputParseError);
    await expect(reschedule(customer, existing.id, { start })).rejects.toBeInstanceOf(
      InputParseError,
    );
    expect(await appointments.list()).toEqual([existing]);
  },
);

it("does not report a successful reschedule when cancellation wins the race", async () => {
  const { appointments, create, cancel, reschedule } = appointmentChanges();
  const created = await create();
  const paused = Promise.withResolvers<void>();
  const resume = Promise.withResolvers<void>();
  vi.spyOn(appointments, "listByWorkerId").mockImplementationOnce(async () => {
    paused.resolve();
    await resume.promise;
    return [created];
  });

  const move = reschedule(customer, created.id, {
    start: Date.parse("2027-01-05T08:00:00Z"),
  });
  const [outcome, cancellation] = await Promise.allSettled([
    move,
    paused.promise
      .then(() => cancel(customer, created.id))
      .finally(resume.resolve),
  ]);
  expect(outcome).toEqual({
    status: "rejected",
    reason: expect.any(ConflictError),
  });
  const cancelled = { ...created, status: "cancelled" };
  expect(cancellation).toEqual({ status: "fulfilled", value: cancelled });
  expect(await appointments.getById(created.id)).toEqual(cancelled);
});

it("does not cancel a rescheduled row using an older snapshot", async () => {
  const { appointments, create, cancel, reschedule } = appointmentChanges();
  const created = await create();
  const paused = Promise.withResolvers<void>();
  const resume = Promise.withResolvers<void>();
  vi.spyOn(appointments, "getById").mockImplementationOnce(async () => {
    paused.resolve();
    await resume.promise;
    return created;
  });

  const [outcome, moved] = await Promise.allSettled([
    cancel(customer, created.id),
    paused.promise
      .then(() =>
        reschedule(customer, created.id, {
          start: Date.parse("2027-01-05T08:00:00Z"),
        }),
      )
      .finally(resume.resolve),
  ]);
  expect(outcome).toEqual({
    status: "rejected",
    reason: expect.any(ConflictError),
  });
  expect(moved).toEqual({
    status: "fulfilled",
    value: await appointments.getById(created.id),
  });
});

it("rejects one of two concurrent moves of the same booking", async () => {
  const { appointments, create, reschedule } = appointmentChanges();
  const created = await create();
  const starts = ["08:00", "09:00"].map((time) =>
    Date.parse(`2027-01-05T${time}:00Z`),
  );
  const outcomes = await Promise.allSettled(
    starts.map((start) => reschedule(customer, created.id, { start })),
  );
  expect(outcomes).toEqual(
    expect.arrayContaining([
      { status: "rejected", reason: expect.any(ConflictError) },
      { status: "fulfilled", value: await appointments.getById(created.id) },
    ]),
  );
});
