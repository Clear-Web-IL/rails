import { expect, it } from "vitest";
import { addIdentifierUseCase } from "@/src/application/use-cases/auth/add-identifier.use-case";
import { changePasswordUseCase } from "@/src/application/use-cases/auth/change-password.use-case";
import { cleanupExpiredGuestsUseCase } from "@/src/application/use-cases/auth/cleanup-expired-guests.use-case";
import { convertGuestUseCase } from "@/src/application/use-cases/auth/convert-guest.use-case";
import { createGuestUseCase } from "@/src/application/use-cases/auth/create-guest.use-case";
import { getPrincipalUseCase } from "@/src/application/use-cases/auth/get-principal.use-case";
import { registerUseCase } from "@/src/application/use-cases/auth/register.use-case";
import { requestOtpUseCase } from "@/src/application/use-cases/auth/request-otp.use-case";
import { signInUseCase } from "@/src/application/use-cases/auth/sign-in.use-case";
import { signInWithOtpUseCase } from "@/src/application/use-cases/auth/sign-in-with-otp.use-case";
import { signOutUseCase } from "@/src/application/use-cases/auth/sign-out.use-case";
import { transferGuestUseCase } from "@/src/application/use-cases/auth/transfer-guest.use-case";
import { updateAccountUseCase } from "@/src/application/use-cases/auth/update-account.use-case";
import { AuthenticationError } from "@/src/entities/errors/common";
import type { Principal } from "@/src/entities/models/principal";
import { AccountsRepositoryMock } from "@/src/infrastructure/repositories/accounts.repository.mock";
import { AppointmentsRepositoryMock } from "@/src/infrastructure/repositories/appointments.repository.mock";
import { OtpChallengesRepositoryMock } from "@/src/infrastructure/repositories/otp-challenges.repository.mock";
import { SessionsRepositoryMock } from "@/src/infrastructure/repositories/sessions.repository.mock";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";
import { OtpDeliveryServiceMock } from "@/src/infrastructure/services/otp-delivery.service.mock";
import { OtpServiceMock } from "@/src/infrastructure/services/otp.service.mock";
import { PasswordHasherMock } from "@/src/infrastructure/services/password-hasher.service.mock";

async function issueOtp(
  challenges: OtpChallengesRepositoryMock,
  otp: OtpServiceMock,
  clock: ClockServiceMock,
  kind: "email" | "phone",
  value: string,
  purpose: "guest" | "sign-in" | "register" | "add-identifier" | "transfer",
) {
  await requestOtpUseCase(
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
  const challenges = new OtpChallengesRepositoryMock();
  const hasher = new PasswordHasherMock();
  const otp = new OtpServiceMock();
  const clock = new ClockServiceMock();

  await issueOtp(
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
    challenges,
    hasher,
    otp,
    clock,
  )({
    email: "dana@example.test",
    phone: "",
    displayName: "Dana",
    password: "password1",
    code: "123456",
  });

  expect(registered.principal.roles).toEqual(["customer"]);
  expect(
    (
      await getPrincipalUseCase(sessions, accounts, workers, clock)(
        registered.session.id,
      )
    ).id,
  ).toBe(registered.principal.id);

  expect(
    (
      await updateAccountUseCase(accounts)(registered.principal, registered.principal.id, {
        displayName: "Dana L",
      })
    ).displayName,
  ).toBe("Dana L");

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
    challenges,
    otp,
    clock,
  )({
    kind: "email",
    value: "dana@example.test",
    code: "123456",
  });
  expect(otpSignIn.principal.id).toBe(registered.principal.id);

  await issueOtp(
    challenges,
    otp,
    clock,
    "phone",
    "0500000000",
    "add-identifier",
  );
  expect(
    (
      await addIdentifierUseCase(accounts, challenges, otp, clock)(
        registered.principal,
        "phone",
        "0500000000",
        "123456",
      )
    ).phone,
  ).toBe("0500000000");

  await signOutUseCase(sessions)(registered.session.id);
  await expect(
    getPrincipalUseCase(sessions, accounts, workers, clock)(
      registered.session.id,
    ),
  ).rejects.toBeInstanceOf(AuthenticationError);
});

it("creates a guest session and converts it", async () => {
  const accounts = new AccountsRepositoryMock();
  const sessions = new SessionsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const challenges = new OtpChallengesRepositoryMock();
  const otp = new OtpServiceMock();
  const hasher = new PasswordHasherMock();
  const clock = new ClockServiceMock();

  await issueOtp(challenges, otp, clock, "phone", "0500000000", "guest");
  const guest = await createGuestUseCase(
    accounts,
    sessions,
    workers,
    new SettingsRepositoryMock(),
    challenges,
    otp,
    clock,
  )({
    email: "",
    phone: "0500000000",
    displayName: "Guest",
    code: "123456",
  });
  expect(guest.principal.guest).toBe(true);

  await issueOtp(challenges, otp, clock, "phone", "0500000000", "register");
  const converted = await convertGuestUseCase(
    accounts,
    workers,
    challenges,
    hasher,
    otp,
    clock,
  )(guest.principal, "password1", "123456");
  expect(converted.guest).toBe(false);
});

it("transfers guest appointments and removes expired guests", async () => {
  const now = Date.parse("2027-01-05T10:00:00.000Z");
  const clock = new ClockServiceMock(now);
  const otp = new OtpServiceMock();
  const challenges = new OtpChallengesRepositoryMock();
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
      challenges,
      otp,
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
  ]);
  const admin: Principal = {
    id: "admin",
    roles: ["administrator"],
    workerIds: [],
    guest: false,
  };
  expect(
    await cleanupExpiredGuestsUseCase(
      expired,
      new AppointmentsRepositoryMock(),
      new SessionsRepositoryMock(),
      new SettingsRepositoryMock(),
      clock,
    )(admin),
  ).toBe(1);
  expect(await expired.getById("guest-2")).toBeNull();
});
