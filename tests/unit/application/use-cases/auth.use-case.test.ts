import { expect, it } from "vitest";
import { addIdentifierUseCase } from "@/src/application/use-cases/auth/add-identifier.use-case";
import { changePasswordUseCase } from "@/src/application/use-cases/auth/change-password.use-case";
import { cleanupExpiredGuestsUseCase } from "@/src/application/use-cases/auth/cleanup-expired-guests.use-case";
import { convertGuestUseCase } from "@/src/application/use-cases/auth/convert-guest.use-case";
import { createGuestUseCase } from "@/src/application/use-cases/auth/create-guest.use-case";
import { getAccountUseCase } from "@/src/application/use-cases/auth/get-account.use-case";
import { getPrincipalUseCase } from "@/src/application/use-cases/auth/get-principal.use-case";
import { listAccountsUseCase } from "@/src/application/use-cases/auth/list-accounts.use-case";
import { registerUseCase } from "@/src/application/use-cases/auth/register.use-case";
import { requestOtpUseCase } from "@/src/application/use-cases/auth/request-otp.use-case";
import { signInUseCase } from "@/src/application/use-cases/auth/sign-in.use-case";
import { signInWithOtpUseCase } from "@/src/application/use-cases/auth/sign-in-with-otp.use-case";
import { signOutUseCase } from "@/src/application/use-cases/auth/sign-out.use-case";
import { transferGuestUseCase } from "@/src/application/use-cases/auth/transfer-guest.use-case";
import { updateAccountUseCase } from "@/src/application/use-cases/auth/update-account.use-case";
import {
  AuthenticationError,
  AuthorizationError,
  ConflictError,
} from "@/src/entities/errors/common";
import type { Principal } from "@/src/entities/models/principal";
import { AccountsRepositoryMock } from "@/src/infrastructure/repositories/accounts.repository.mock";
import { AppointmentsRepositoryMock } from "@/src/infrastructure/repositories/appointments.repository.mock";
import { OtpChallengesRepository } from "@/src/infrastructure/repositories/otp-challenges.repository";
import { SessionsRepositoryMock } from "@/src/infrastructure/repositories/sessions.repository.mock";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";
import { InMemoryUnitOfWork } from "@/src/infrastructure/services/in-memory-unit-of-work.service";
import { OtpConsumerService } from "@/src/infrastructure/services/otp-consumer.service";
import { OtpDeliveryServiceMock } from "@/src/infrastructure/services/otp-delivery.service.mock";
import { OtpServiceMock } from "@/src/infrastructure/services/otp.service.mock";
import { PasswordHasherMock } from "@/src/infrastructure/services/password-hasher.service.mock";

function otpFixture() {
  const unitOfWork = new InMemoryUnitOfWork();
  const challenges = new OtpChallengesRepository(unitOfWork.table());
  const otp = new OtpServiceMock();
  return { challenges, otp, consumer: new OtpConsumerService(challenges, otp, unitOfWork) };
}

async function issueOtp(
  accounts: AccountsRepositoryMock,
  challenges: OtpChallengesRepository,
  otp: OtpServiceMock,
  clock: ClockServiceMock,
  kind: "email" | "phone",
  value: string,
  purpose: "guest" | "sign-in" | "register" | "add-identifier" | "transfer",
) {
  await requestOtpUseCase(
    accounts,
    challenges,
    otp,
    new OtpDeliveryServiceMock(),
    clock,
  )({ kind, value, purpose });
}

it("registers, signs in, resolves a principal, and signs out", async () => {
  const accounts = new AccountsRepositoryMock();
  const sessions = new SessionsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const hasher = new PasswordHasherMock();
  const clock = new ClockServiceMock();
  const { challenges, otp, consumer } = otpFixture();

  await issueOtp(
    accounts,
    challenges,
    otp,
    clock,
    "email",
    "dana@example.test",
    "register",
  );

  const registered = await registerUseCase(
    accounts,
    sessions,
    workers,
    consumer,
    hasher,
    clock,
  )({
    email: "dana@example.test",
    phone: "",
    displayName: "Dana",
    password: "password1",
    code: "123456",
  });

  expect(registered.principal.roles).toEqual(["customer"]);
  const profile = await getAccountUseCase(accounts)(registered.principal);
  expect(profile.displayName).toBe("Dana");
  expect(profile).not.toHaveProperty("passwordHash");
  expect(
    (
      await getPrincipalUseCase(sessions, accounts, workers, clock)(
        registered.session.id,
      )
    ).id,
  ).toBe(registered.principal.id);

  const updated = await updateAccountUseCase(accounts, workers)(
    registered.principal,
    registered.principal.id,
    { displayName: "Dana L" },
  );
  expect(updated.displayName).toBe("Dana L");
  expect(updated).not.toHaveProperty("passwordHash");
  expect(await updateAccountUseCase(accounts, workers)(
    registered.principal, registered.principal.id, {},
  )).not.toHaveProperty("passwordHash");
  const admin: Principal = {
    id: "admin", roles: ["administrator"], workerIds: [], guest: false,
  };
  const profiles = await listAccountsUseCase(accounts)(admin);
  expect(profiles).toEqual([updated]);

  await changePasswordUseCase(accounts, hasher)(
    registered.principal,
    "password1",
    "password2",
  );

  const signedIn = await signInUseCase(
    accounts,
    sessions,
    workers,
    hasher,
    clock,
  )({
    email: "dana@example.test",
    phone: "",
    password: "password2",
  });
  expect(signedIn.principal.id).toBe(registered.principal.id);

  await issueOtp(
    accounts,
    challenges,
    otp,
    clock,
    "email",
    "dana@example.test",
    "sign-in",
  );
  const otpSignIn = await signInWithOtpUseCase(
    accounts,
    sessions,
    workers,
    consumer,
    clock,
  )({
    kind: "email",
    value: "dana@example.test",
    code: "123456",
  });
  expect(otpSignIn.principal.id).toBe(registered.principal.id);

  await issueOtp(
    accounts,
    challenges,
    otp,
    clock,
    "phone",
    "0500000000",
    "add-identifier",
  );
  const withPhone = await addIdentifierUseCase(accounts, consumer, clock)(
    registered.principal,
    "phone",
    "0500000000",
    "123456",
  );
  expect(withPhone.phone).toBe("0500000000");
  expect(withPhone).not.toHaveProperty("passwordHash");

  await signOutUseCase(sessions)(registered.session.id);
  await expect(
    getPrincipalUseCase(sessions, accounts, workers, clock)(
      registered.session.id,
    ),
  ).rejects.toBeInstanceOf(AuthenticationError);
});

it("creates a guest session, lets the guest return, and converts it", async () => {
  const accounts = new AccountsRepositoryMock();
  const sessions = new SessionsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const hasher = new PasswordHasherMock();
  const clock = new ClockServiceMock();
  const { challenges, otp, consumer } = otpFixture();
  const settings = new SettingsRepositoryMock();

  await issueOtp(accounts, challenges, otp, clock, "phone", "0500000000", "guest");
  const guest = await createGuestUseCase(
    accounts,
    sessions,
    workers,
    settings,
    consumer,
    clock,
  )({
    email: "",
    phone: "0500000000",
    displayName: "Guest",
    code: "123456",
  });
  expect(guest.principal.guest).toBe(true);

  await settings.update({ guestBookingEnabled: false });
  await expect(createGuestUseCase(
    accounts, sessions, workers, settings, consumer, clock,
  )({
    email: "",
    phone: "0500000002",
    displayName: "New guest",
    code: "123456",
  })).rejects.toThrow("Guest booking is disabled");

  await issueOtp(accounts, challenges, otp, clock, "phone", "0500000000", "guest");
  const returning = await createGuestUseCase(
    accounts,
    sessions,
    workers,
    settings,
    consumer,
    clock,
  )({
    email: "",
    phone: "0500000000",
    displayName: "Guest",
    code: "123456",
  });
  expect(returning.principal.id).toBe(guest.principal.id);

  await issueOtp(
    accounts,
    challenges,
    otp,
    clock,
    "phone",
    "0500000000",
    "register",
  );
  const converted = await convertGuestUseCase(
    accounts,
    sessions,
    workers,
    consumer,
    hasher,
    clock,
  )(guest.principal, "password1", "123456");
  expect(converted.principal).toMatchObject({ id: guest.principal.id, guest: false });
  const getPrincipal = getPrincipalUseCase(sessions, accounts, workers, clock);
  await expect(getPrincipal(guest.session.id)).rejects.toBeInstanceOf(AuthenticationError);
  await expect(getPrincipal(returning.session.id)).rejects.toBeInstanceOf(AuthenticationError);
  await expect(getPrincipal(converted.session.id)).resolves.toEqual(converted.principal);
});

it("transfers guest appointments and removes expired guests", async () => {
  const now = Date.parse("2027-01-05T10:00:00.000Z");
  const clock = new ClockServiceMock(now);
  const { challenges, otp, consumer } = otpFixture();
  const sessions = new SessionsRepositoryMock();
  const appointments = new AppointmentsRepositoryMock();
  const accounts = new AccountsRepositoryMock([
    {
      id: "guest-1",
      email: "",
      phone: "0500000001",
      displayName: "Guest",
      passwordHash: null,
      guest: true,
      roles: ["customer"],
      createdAt: now - 40 * 24 * 60 * 60 * 1000,
    },
    {
      id: "dana",
      email: "dana@example.test",
      phone: "",
      displayName: "Dana",
      passwordHash: "hashed:password1",
      guest: false,
      roles: ["customer"],
      createdAt: now,
    },
  ]);
  await appointments.create({
    start: now + 60_000,
    end: now + 1_860_000,
    workerId: "noa",
    serviceId: "cut",
    ownerId: "guest-1",
    status: "booked",
    createdAt: now,
  });

  const guest: Principal = {
    id: "guest-1",
    roles: ["customer"],
    workerIds: [],
    guest: true,
  };
  await issueOtp(
    accounts,
    challenges,
    otp,
    clock,
    "email",
    "dana@example.test",
    "transfer",
  );
  expect(
    await transferGuestUseCase(
      accounts,
      appointments,
      sessions,
      new WorkersRepositoryMock(),
      consumer,
      clock,
    )(guest, "email", "dana@example.test", "123456"),
  ).toBe(1);
  expect(await accounts.getById("guest-1")).toBeNull();
  expect((await appointments.listByOwnerId("dana"))[0]?.ownerId).toBe("dana");

  const expired = new AccountsRepositoryMock([
    {
      id: "guest-2",
      email: "",
      phone: "0500000002",
      displayName: "Old guest",
      passwordHash: null,
      guest: true,
      roles: ["customer"],
      createdAt: now - 40 * 24 * 60 * 60 * 1000,
    },
    {
      id: "guest-3",
      email: "",
      phone: "0500000003",
      displayName: "Booked guest",
      passwordHash: null,
      guest: true,
      roles: ["customer"],
      createdAt: now - 40 * 24 * 60 * 60 * 1000,
    },
  ]);
  const futureAppointments = new AppointmentsRepositoryMock();
  await futureAppointments.create({
    start: now + 60_000,
    end: now + 1_860_000,
    workerId: "noa",
    serviceId: "cut",
    ownerId: "guest-3",
    status: "booked",
    createdAt: now,
  });
  const admin: Principal = {
    id: "admin",
    roles: ["administrator"],
    workerIds: [],
    guest: false,
  };
  expect(
    await cleanupExpiredGuestsUseCase(
      expired,
      futureAppointments,
      new SessionsRepositoryMock(),
      new SettingsRepositoryMock(),
      new WorkersRepositoryMock(),
      clock,
    )(admin),
  ).toBe(1);
  expect(await expired.getById("guest-2")).toBeNull();
  expect(await expired.getById("guest-3")).not.toBeNull();
  expect(await listAccountsUseCase(expired)(admin)).toHaveLength(1);
});

it("keeps an OTP when a later identity check fails", async () => {
  const accounts = new AccountsRepositoryMock([
    {
      id: "dana",
      email: "dana@example.test",
      phone: "",
      displayName: "Dana",
      passwordHash: "hashed:password1",
      guest: false,
      roles: ["customer"],
      createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
    },
  ]);
  const sessions = new SessionsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const clock = new ClockServiceMock();
  const { challenges, otp, consumer } = otpFixture();

  await expect(
    issueOtp(
      accounts,
      challenges,
      otp,
      clock,
      "email",
      "dana@example.test",
      "register",
    ),
  ).rejects.toBeInstanceOf(AuthorizationError);

  await expect(
    signInWithOtpUseCase(accounts, sessions, workers, consumer, clock)({
      kind: "email",
      value: "missing@example.test",
      code: "123456",
    }),
  ).rejects.toBeInstanceOf(AuthenticationError);
});

it("rejects replacing an identifier and dropping a worker role", async () => {
  const accounts = new AccountsRepositoryMock([
    {
      id: "account-noa",
      email: "noa@example.test",
      phone: "0500000000",
      displayName: "Noa",
      passwordHash: "hashed:password1",
      guest: false,
      roles: ["worker"],
      createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
    },
  ]);
  const workers = new WorkersRepositoryMock();
  const principal: Principal = {
    id: "account-noa",
    roles: ["worker"],
    workerIds: ["noa"],
    guest: false,
  };
  const admin: Principal = {
    id: "admin",
    roles: ["administrator"],
    workerIds: [],
    guest: false,
  };

  await expect(
    addIdentifierUseCase(
      accounts,
      otpFixture().consumer,
      new ClockServiceMock(),
    )(principal, "phone", "0500000001", "123456"),
  ).rejects.toBeInstanceOf(ConflictError);

  await expect(
    updateAccountUseCase(accounts, workers)(admin, "account-noa", {
      roles: ["customer"],
    }),
  ).rejects.toBeInstanceOf(ConflictError);
});
