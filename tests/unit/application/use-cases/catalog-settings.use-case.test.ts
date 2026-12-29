import { expect, it, vi } from "vitest";
import { createServiceUseCase } from "@/src/application/use-cases/services/create-service.use-case";
import { deleteServiceUseCase } from "@/src/application/use-cases/services/delete-service.use-case";
import { getServiceUseCase } from "@/src/application/use-cases/services/get-service.use-case";
import { updateServiceUseCase } from "@/src/application/use-cases/services/update-service.use-case";
import { getSettingsUseCase } from "@/src/application/use-cases/settings/get-settings.use-case";
import { updateSettingsUseCase } from "@/src/application/use-cases/settings/update-settings.use-case";
import { createWorkerUseCase } from "@/src/application/use-cases/workers/create-worker.use-case";
import { deleteWorkerUseCase } from "@/src/application/use-cases/workers/delete-worker.use-case";
import { getWorkerUseCase } from "@/src/application/use-cases/workers/get-worker.use-case";
import { getWorkersUseCase } from "@/src/application/use-cases/workers/get-workers.use-case";
import { replaceWorkerHoursUseCase } from "@/src/application/use-cases/workers/replace-worker-hours.use-case";
import { updateWorkerUseCase } from "@/src/application/use-cases/workers/update-worker.use-case";
import {
  AuthorizationError,
  BookingRuleError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { Appointment } from "@/src/entities/models/appointment";
import type { Principal } from "@/src/entities/models/principal";
import { defaultSettings } from "@/src/entities/models/settings";
import type { Hours } from "@/src/entities/models/worker";
import { AccountsRepositoryMock } from "@/src/infrastructure/repositories/accounts.repository.mock";
import { AppointmentsRepositoryMock } from "@/src/infrastructure/repositories/appointments.repository.mock";
import { ServicesRepositoryMock } from "@/src/infrastructure/repositories/services.repository.mock";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";

const admin: Principal = {
  id: "admin",
  roles: ["administrator"],
  workerIds: [],
  guest: false,
};

const customer: Principal = {
  id: "dana",
  roles: ["customer"],
  workerIds: [],
  guest: false,
};

const now = Date.parse("2027-01-05T10:00:00.000Z");
const clock = new ClockServiceMock(now);
const minute = 60_000;

const replacementWorker = {
  accountId: "account-omar",
  serviceIds: ["cut"],
  names: { en: "Omar", he: "עומר" },
  phone: "",
  image: "",
  bio: "",
};

function makeWorkerAccounts() {
  return new AccountsRepositoryMock([
    {
      id: replacementWorker.accountId,
      email: "omar@example.test",
      phone: "",
      displayName: "Omar",
      passwordHash: "hashed:password1",
      guest: false,
      roles: ["worker"],
      createdAt: now,
    },
  ]);
}

it("rejects creating or reassigning a worker profile to a guest", async () => {
  const accounts = new AccountsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const services = new ServicesRepositoryMock();
  const guestId = "guest";
  vi.spyOn(accounts, "getById").mockResolvedValue({
    id: guestId,
    email: "guest@example.test",
    phone: "",
    displayName: "Guest",
    passwordHash: null,
    guest: true,
    roles: ["worker"],
    createdAt: now,
  });

  await expect(createWorkerUseCase(workers, accounts, services, new SettingsRepositoryMock())(
    admin, { ...replacementWorker, accountId: guestId },
  )).rejects.toBeInstanceOf(AuthorizationError);
  await expect(updateWorkerUseCase(workers, accounts, services, new AppointmentsRepositoryMock(), clock)(
    admin, "noa", { accountId: guestId },
  )).rejects.toBeInstanceOf(AuthorizationError);
  expect((await workers.getById("noa"))?.accountId).toBe("account-noa");
});

function makeAppointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: "appointment",
    workerId: "noa",
    serviceId: "cut",
    ownerId: customer.id,
    status: "booked",
    start: now - 15 * minute,
    end: now + 15 * minute,
    createdAt: now - 60 * minute,
    ...overrides,
  };
}

it("reads and writes catalog records for an administrator", async () => {
  const services = new ServicesRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const accounts = new AccountsRepositoryMock([
    {
      id: "account-dana",
      email: "dana@example.test",
      phone: "",
      displayName: "Dana",
      passwordHash: "hashed:password1",
      guest: false,
      roles: ["worker"],
      createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
    },
    {
      id: "account-admin",
      email: "admin@example.test",
      phone: "",
      displayName: "Admin",
      passwordHash: "hashed:password1",
      guest: false,
      roles: ["administrator"],
      createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
    },
  ]);
  const appointments = new AppointmentsRepositoryMock();
  const settings = new SettingsRepositoryMock();

  expect((await getServiceUseCase(services)("cut")).durationMinutes).toBe(30);
  expect((await getWorkerUseCase(workers)("noa")).accountId).toBe("account-noa");

  const created = await createServiceUseCase(services)(admin, {
    names: { en: "Color", he: "צבע" },
    durationMinutes: 60,
    price: 200,
    image: "",
    description: "",
  });
  expect(
    (
      await updateServiceUseCase(services, appointments, clock)(
        admin,
        created.id,
        { price: 220 },
      )
    ).price,
  ).toBe(220);
  await deleteServiceUseCase(services, workers, appointments)(admin, created.id);
  await expect(getServiceUseCase(services)(created.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(
    deleteServiceUseCase(services, workers, appointments)(admin, "cut"),
  ).rejects.toBeInstanceOf(ConflictError);

  const createWorker = createWorkerUseCase(
    workers,
    accounts,
    services,
    settings,
  );
  await expect(
    createWorker(admin, {
      accountId: "account-admin",
      serviceIds: ["cut"],
      names: { en: "Admin", he: "מנהל" },
      phone: "",
      image: "",
      bio: "",
    }),
  ).rejects.toBeInstanceOf(AuthorizationError);

  const worker = await createWorker(admin, {
    accountId: "account-dana",
    serviceIds: ["cut"],
    names: { en: "Dana", he: "דנה" },
    phone: "",
    image: "",
    bio: "",
  });
  expect(
    (await getWorkersUseCase(workers)()).map((entry) => entry.id),
  ).toEqual(["noa", "omar"]);
  expect(
    (
      await updateWorkerUseCase(workers, accounts, services, appointments, clock)(
        admin,
        worker.id,
        { bio: "Colorist" },
      )
    ).bio,
  ).toBe("Colorist");
  expect(
    (
      await replaceWorkerHoursUseCase(workers, appointments, settings, clock)(
        admin,
        worker.id,
        [{ weekday: 1, startMinute: 600, endMinute: 720 }],
      )
    ).hours,
  ).toHaveLength(1);
  await deleteWorkerUseCase(workers, appointments, settings)(admin, worker.id);
});

it("rejects catalog writes from a customer", async () => {
  await expect(
    createServiceUseCase(new ServicesRepositoryMock())(customer, {
      names: { en: "Color", he: "" },
      durationMinutes: 60,
      price: 200,
      image: "",
      description: "",
    }),
  ).rejects.toBeInstanceOf(AuthorizationError);
});

it("reads and updates settings", async () => {
  const settings = new SettingsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  expect((await getSettingsUseCase(settings)()).timeZone).toBe("Asia/Jerusalem");
  expect(
    (
      await updateSettingsUseCase(settings, workers)(admin, {
        bookingEnabled: false,
      })
    ).bookingEnabled,
  ).toBe(false);
  await expect(
    updateSettingsUseCase(settings, workers)(admin, { workerMode: "single" }),
  ).rejects.toBeInstanceOf(BookingRuleError);
});

it("keeps exactly one worker in single mode", async () => {
  const settings = new SettingsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const createWorker = createWorkerUseCase(
    workers,
    makeWorkerAccounts(),
    new ServicesRepositoryMock(),
    settings,
  );
  const deleteWorker = deleteWorkerUseCase(
    workers,
    new AppointmentsRepositoryMock(),
    settings,
  );
  const updateSettings = updateSettingsUseCase(settings, workers);

  await deleteWorker(admin, "omar");
  await expect(
    updateSettings(admin, { workerMode: "single" }),
  ).resolves.toMatchObject({ workerMode: "single" });
  await expect(
    createWorker(admin, replacementWorker),
  ).rejects.toBeInstanceOf(BookingRuleError);
  await expect(deleteWorker(admin, "noa")).rejects.toBeInstanceOf(
    BookingRuleError,
  );
  expect((await workers.list()).map(({ id }) => id)).toEqual(["noa"]);

  await updateSettings(admin, { workerMode: "multiple" });
  await deleteWorker(admin, "noa");
  await expect(
    updateSettings(admin, { workerMode: "single" }),
  ).rejects.toBeInstanceOf(BookingRuleError);
  await expect(
    createWorker(admin, replacementWorker),
  ).resolves.toMatchObject({ accountId: replacementWorker.accountId });
});

it("allows creating the missing worker in an existing empty single-worker catalog", async () => {
  const settings = new SettingsRepositoryMock({
    ...defaultSettings,
    workerMode: "single",
  });
  const workers = new WorkersRepositoryMock([]);
  const createWorker = createWorkerUseCase(
    workers,
    makeWorkerAccounts(),
    new ServicesRepositoryMock(),
    settings,
  );
  await createWorker(admin, replacementWorker);
  expect(await workers.list()).toHaveLength(1);
});

it.each([
  ["future", { start: now + minute, end: now + 31 * minute }],
  ["in-progress", {}],
] satisfies [string, Partial<Appointment>][])(
  "protects %s bookings from conflicting catalog changes",
  async (_label, overrides) => {
    const workers = new WorkersRepositoryMock();
    const services = new ServicesRepositoryMock();
    const appointments = new AppointmentsRepositoryMock([
      makeAppointment(overrides),
    ]);
    const replaceHours = replaceWorkerHoursUseCase(
      workers,
      appointments,
      new SettingsRepositoryMock(),
      clock,
    );
    const updateService = updateServiceUseCase(services, appointments, clock);
    const updateWorker = updateWorkerUseCase(
      workers,
      new AccountsRepositoryMock(),
      services,
      appointments,
      clock,
    );

    await expect(replaceHours(admin, "noa", [])).rejects.toBeInstanceOf(
      ConflictError,
    );
    await expect(
      updateService(admin, "cut", { durationMinutes: 45 }),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(
      updateWorker(admin, "noa", { serviceIds: ["style"] }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect(await workers.getById("noa")).toMatchObject({
      serviceIds: ["cut", "style"],
    });

    await expect(
      updateWorker(admin, "noa", { serviceIds: ["cut"] }),
    ).resolves.toMatchObject({ serviceIds: ["cut"] });
    await expect(
      updateService(admin, "cut", { price: 100, durationMinutes: 30 }),
    ).resolves.toMatchObject({ price: 100, durationMinutes: 30 });
    await expect(
      updateService(admin, "style", { durationMinutes: 60 }),
    ).resolves.toMatchObject({ durationMinutes: 60 });
    const hours: Hours[] = [{ weekday: 2, startMinute: 660, endMinute: 780 }];
    await expect(replaceHours(admin, "noa", hours)).resolves.toMatchObject({
      hours,
    });
  },
);

it("allows catalog changes with only ended or cancelled bookings", async () => {
  const workers = new WorkersRepositoryMock();
  const services = new ServicesRepositoryMock();
  const appointments = new AppointmentsRepositoryMock([
    makeAppointment({ id: "past", end: now - minute }),
    makeAppointment({ id: "just-ended", end: now }),
    makeAppointment({ id: "cancelled", status: "cancelled" }),
  ]);
  const replaceHours = replaceWorkerHoursUseCase(
    workers,
    appointments,
    new SettingsRepositoryMock(),
    clock,
  );
  const updateService = updateServiceUseCase(services, appointments, clock);
  const updateWorker = updateWorkerUseCase(
    workers,
    new AccountsRepositoryMock(),
    services,
    appointments,
    clock,
  );

  await expect(replaceHours(admin, "noa", [])).resolves.toMatchObject({
    hours: [],
  });
  await expect(
    updateService(admin, "cut", { durationMinutes: 45 }),
  ).resolves.toMatchObject({ durationMinutes: 45 });
  await expect(
    updateWorker(admin, "noa", { serviceIds: [] }),
  ).resolves.toMatchObject({ serviceIds: [] });
});

it("allows removing an offer booked with a different worker", async () => {
  const updateWorker = updateWorkerUseCase(
    new WorkersRepositoryMock(),
    new AccountsRepositoryMock(),
    new ServicesRepositoryMock(),
    new AppointmentsRepositoryMock([makeAppointment({ workerId: "omar" })]),
    clock,
  );
  await expect(
    updateWorker(admin, "noa", { serviceIds: ["style"] }),
  ).resolves.toMatchObject({ serviceIds: ["style"] });
});

it("still prevents deleting workers and services with appointment history", async () => {
  const workers = new WorkersRepositoryMock();
  const appointments = new AppointmentsRepositoryMock([
    makeAppointment({ serviceId: "style", end: now, status: "cancelled" }),
  ]);
  const deleteWorker = deleteWorkerUseCase(
    workers,
    appointments,
    new SettingsRepositoryMock(),
  );
  const deleteService = deleteServiceUseCase(
    new ServicesRepositoryMock(),
    new WorkersRepositoryMock([]),
    appointments,
  );
  await expect(deleteWorker(admin, "noa")).rejects.toBeInstanceOf(
    ConflictError,
  );
  await expect(deleteService(admin, "style")).rejects.toBeInstanceOf(
    ConflictError,
  );
});
