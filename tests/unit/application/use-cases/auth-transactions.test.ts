import { expect, it, vi } from "vitest";

import { cleanupExpiredGuestsUseCase } from "@/src/application/use-cases/auth/cleanup-expired-guests.use-case";
import { convertGuestUseCase } from "@/src/application/use-cases/auth/convert-guest.use-case";
import { registerUseCase } from "@/src/application/use-cases/auth/register.use-case";
import { requestOtpUseCase } from "@/src/application/use-cases/auth/request-otp.use-case";
import { transferGuestUseCase } from "@/src/application/use-cases/auth/transfer-guest.use-case";
import { updateAccountUseCase } from "@/src/application/use-cases/auth/update-account.use-case";
import { AuthenticationError, ConflictError } from "@/src/entities/errors/common";
import type { Principal } from "@/src/entities/models/principal";
import { AccountsRepository } from "@/src/infrastructure/repositories/accounts.repository";
import { AppointmentsRepository } from "@/src/infrastructure/repositories/appointments.repository";
import { OtpChallengesRepository } from "@/src/infrastructure/repositories/otp-challenges.repository";
import { SessionsRepository } from "@/src/infrastructure/repositories/sessions.repository";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";
import { InMemoryUnitOfWork } from "@/src/infrastructure/services/in-memory-unit-of-work.service";
import { OtpConsumerService } from "@/src/infrastructure/services/otp-consumer.service";
import { OtpDeliveryServiceMock } from "@/src/infrastructure/services/otp-delivery.service.mock";
import { OtpServiceMock } from "@/src/infrastructure/services/otp.service.mock";
import { PasswordHasherMock } from "@/src/infrastructure/services/password-hasher.service.mock";

const guest = {
  id: "guest",
  email: "guest@example.test",
  phone: "",
  displayName: "Guest",
  passwordHash: null,
  guest: true,
  roles: ["customer" as const],
  createdAt: 0,
};

const member = {
  ...guest,
  id: "member",
  email: "member@example.test",
  guest: false,
  passwordHash: "fixture",
};

function fixture() {
  const unitOfWork = new InMemoryUnitOfWork();
  const accounts = new AccountsRepository(unitOfWork.table(), [guest, member]);
  const appointments = new AppointmentsRepository(unitOfWork.table());
  const sessions = new SessionsRepository(unitOfWork.table());
  const challenges = new OtpChallengesRepository(unitOfWork.table());
  const workers = new WorkersRepositoryMock();
  const otp = new OtpServiceMock();
  const clock = new ClockServiceMock();
  const hasher = new PasswordHasherMock();
  const consumer = new OtpConsumerService(challenges, otp, unitOfWork);
  return {
    unitOfWork, accounts, appointments, sessions, challenges, clock, workers,
    request: requestOtpUseCase(accounts, challenges, otp, new OtpDeliveryServiceMock(), clock),
    register: registerUseCase(accounts, sessions, workers, consumer, hasher, clock),
    convert: convertGuestUseCase(accounts, sessions, workers, consumer, hasher, clock),
    transfer: transferGuestUseCase(accounts, appointments, sessions, workers, consumer, clock),
    cleanup: cleanupExpiredGuestsUseCase(
      accounts, appointments, sessions, new SettingsRepositoryMock(), workers, clock,
    ),
    update: updateAccountUseCase(accounts, workers),
  };
}

const guestPrincipal: Principal = {
  id: guest.id,
  roles: guest.roles,
  guest: true,
  workerIds: [],
};

it("keeps the registration code and guest data after a failed write, then upgrades the same account", async () => {
  const { accounts, appointments, sessions, challenges, clock, request, register } = fixture();
  const oldSession = await sessions.create({ accountId: guest.id, expiresAt: clock.now() + 60_000 });
  const appointment = await appointments.create({
    start: 60_000, end: 120_000, serviceId: "cut", workerId: "noa",
    ownerId: guest.id, status: "booked", createdAt: 0,
  });
  await request({ kind: "email", value: guest.email, purpose: "register" });
  const input = {
    email: guest.email, phone: "", displayName: "Registered Guest",
    password: "example-password", code: "123456",
  };

  await expect(register({ ...input, code: "654321" })).rejects.toBeInstanceOf(AuthenticationError);
  expect((await challenges.get("email", guest.email, "register"))?.attempts).toBe(1);

  const createSession = sessions.create.bind(sessions);
  vi.spyOn(sessions, "create").mockImplementationOnce(async (input) => {
    await createSession(input);
    throw new Error("Session write failed");
  });
  await expect(register(input)).rejects.toThrow("Session write failed");
  expect(await accounts.getById(guest.id)).toEqual(guest);
  expect(await sessions.listByAccountId(guest.id)).toEqual([oldSession]);
  expect((await challenges.get("email", guest.email, "register"))?.attempts).toBe(1);

  const registered = await register(input);
  expect(registered.principal).toMatchObject({ id: guest.id, guest: false });
  expect(await accounts.getById(guest.id)).toMatchObject({ displayName: input.displayName });
  expect(await appointments.getById(appointment.id)).toMatchObject({ ownerId: guest.id });
  expect(await sessions.listByAccountId(guest.id)).toEqual([registered.session]);
  expect(await challenges.get("email", guest.email, "register")).toBeNull();
});

it("rolls back a partial guest transfer and retries with the same code", async () => {
  const { accounts, appointments, sessions, challenges, clock, request, transfer } = fixture();
  const session = await sessions.create({ accountId: guest.id, expiresAt: clock.now() + 60_000 });
  const booking = {
    start: 60_000, end: 120_000, serviceId: "cut", workerId: "noa",
    ownerId: guest.id, status: "booked" as const, createdAt: 0,
  };
  await appointments.create(booking);
  const second = await appointments.create({ ...booking, start: 120_000, end: 180_000 });
  await request({ kind: "email", value: member.email, purpose: "transfer" });

  const update = appointments.update.bind(appointments);
  const spy = vi.spyOn(appointments, "update").mockImplementation(async (id, patch) =>
    id === second.id ? null : update(id, patch),
  );
  await expect(transfer(guestPrincipal, "email", member.email, "123456"))
    .rejects.toBeInstanceOf(ConflictError);
  expect(await appointments.listByOwnerId(guest.id)).toHaveLength(2);
  expect(await appointments.listByOwnerId(member.id)).toHaveLength(0);
  expect(await accounts.getById(guest.id)).toEqual(guest);
  expect(await sessions.getById(session.id)).toEqual(session);
  expect(await challenges.get("email", member.email, "transfer")).not.toBeNull();

  spy.mockRestore();
  expect(await transfer(guestPrincipal, "email", member.email, "123456")).toBe(2);
  expect(await appointments.listByOwnerId(member.id)).toHaveLength(2);
  expect(await accounts.getById(guest.id)).toBeNull();
  expect(await sessions.getById(session.id)).toBeNull();
  expect(await challenges.get("email", member.email, "transfer")).toBeNull();
});

it("does not commit a guest transfer that missed a concurrent booking", async () => {
  const { appointments, accounts, challenges, request, transfer } = fixture();
  const booking = {
    start: 60_000, end: 120_000, serviceId: "cut", workerId: "noa",
    ownerId: guest.id, status: "booked" as const, createdAt: 0,
  };
  await appointments.create(booking);
  await request({ kind: "email", value: member.email, purpose: "transfer" });

  const reachedUpdate = Promise.withResolvers<void>();
  const resumeTransfer = Promise.withResolvers<void>();
  const update = appointments.update.bind(appointments);
  vi.spyOn(appointments, "update").mockImplementationOnce(async (id, patch) => {
    reachedUpdate.resolve();
    await resumeTransfer.promise;
    return update(id, patch);
  });
  const pending = transfer(guestPrincipal, "email", member.email, "123456");
  const rejected = expect(pending).rejects.toBeInstanceOf(ConflictError);
  await reachedUpdate.promise;
  try {
    await appointments.create({ ...booking, start: 120_000, end: 180_000 });
  } finally {
    resumeTransfer.resolve();
  }
  await rejected;
  expect(await accounts.getById(guest.id)).toEqual(guest);
  expect(await appointments.listByOwnerId(guest.id)).toHaveLength(2);
  expect(await challenges.get("email", member.email, "transfer")).not.toBeNull();
  expect(await transfer(guestPrincipal, "email", member.email, "123456")).toBe(2);
});

it("cannot remove the only administrator, even through concurrent role edits", async () => {
  const { accounts, unitOfWork, update } = fixture();
  await accounts.update(member.id, { roles: ["administrator"] });
  const admin: Principal = { id: member.id, roles: ["administrator"], guest: false, workerIds: [] };
  const demote = (id: string) => unitOfWork.run(() => update(admin, id, { roles: ["customer"] }));
  await expect(demote(member.id)).rejects.toThrow("At least one administrator is required");

  const second = await accounts.create({
    ...member, email: "second@example.test", roles: ["administrator"],
  });
  const concurrent = await Promise.allSettled([demote(admin.id), demote(second.id)]);
  expect(concurrent.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  expect((await accounts.list()).filter((account) => account.roles.includes("administrator"))).toHaveLength(1);
});

it("keeps the original sessions and OTP if session rotation fails during guest conversion", async () => {
  const { accounts, sessions, challenges, clock, request, convert } = fixture();
  const old = await sessions.create({ accountId: guest.id, expiresAt: clock.now() + 60_000 });
  await request({ kind: "email", value: guest.email, purpose: "register" });

  vi.spyOn(sessions, "create").mockRejectedValueOnce(new Error("Session write failed"));
  await expect(convert(guestPrincipal, "example-password", "123456")).rejects.toThrow("Session write failed");
  expect(await accounts.getById(guest.id)).toEqual(guest);
  expect(await sessions.listByAccountId(guest.id)).toEqual([old]);
  expect(await challenges.get("email", guest.email, "register")).not.toBeNull();

  const result = await convert(guestPrincipal, "example-password", "123456");
  expect(result.principal).toMatchObject({ id: guest.id, guest: false });
  expect(await sessions.listByAccountId(guest.id)).toEqual([result.session]);
  expect(await challenges.get("email", guest.email, "register")).toBeNull();
});

it("rejects guest staff roles and preserves guests with an existing worker link during deletion flows", async () => {
  const { accounts, unitOfWork, workers, update, request, challenges, transfer, cleanup } = fixture();
  await accounts.update(member.id, { roles: ["administrator"] });
  const admin: Principal = { id: member.id, roles: ["administrator"], guest: false, workerIds: [] };
  await expect(unitOfWork.run(() => update(admin, guest.id, { roles: ["worker"] })))
    .rejects.toThrow("Guests can only have the customer role");
  await expect(unitOfWork.run(() => update(admin, guest.id, { roles: ["customer", "administrator"] })))
    .rejects.toThrow("Guests can only have the customer role");

  const legacyWorker = await workers.create({
    accountId: guest.id, serviceIds: ["cut"], names: { en: "Legacy", he: "" },
    phone: "", image: "", bio: "",
  });
  await request({ kind: "email", value: member.email, purpose: "transfer" });
  await expect(transfer(guestPrincipal, "email", member.email, "123456"))
    .rejects.toThrow("Guest account has staff associations");
  expect(await unitOfWork.run(() => cleanup(admin))).toBe(0);
  expect(await accounts.getById(guest.id)).toEqual(guest);
  expect(await workers.getById(legacyWorker.id)).not.toBeNull();
  expect(await challenges.get("email", member.email, "transfer")).not.toBeNull();
});
