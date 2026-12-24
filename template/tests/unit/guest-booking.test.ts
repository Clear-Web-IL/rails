import { expect, it } from "vitest";
import { requestOtp } from "@/src/modules/authentication/application/use-cases/request-otp.use-case";
import { verifyOtp } from "@/src/modules/authentication/application/use-cases/verify-otp.use-case";
import { registerAccount } from "@/src/modules/authentication/application/use-cases/register-account.use-case";
import { MemoryIdentity } from "@/src/modules/authentication/infrastructure/memory-identity.repository";
import {
  createOtpDelivery,
  resetOtpLimits,
} from "@/src/modules/authentication/infrastructure/otp-delivery";
import { appointmentAccess } from "@/src/modules/appointment-management/entities/access";
import { listAppointments } from "@/src/modules/appointment-management/application/use-cases/list-appointments.use-case";
import { bookAppointment } from "@/src/modules/appointment-management/application/use-cases/book-appointment.use-case";
import { transferGuestAppointments } from "@/src/composition/transfer-guest-appointments";
import { MemoryAppointments } from "@/src/modules/appointment-management/infrastructure/memory-appointments.repository";
import { Forbidden } from "@/src/core/errors";
import { appointments, catalog } from "../fakes";
import { defaultSettings } from "@/src/core/config";

it("lets a guest see only upcoming appointments and hides historical rows", async () => {
  process.env.OTP_DELIVERY = "memory";
  resetOtpLimits();
  const identities = new MemoryIdentity({ demo: false, clock: () => 1_000 });
  const requested = await requestOtp(identities, () => 1_000, createOtpDelivery())({
    kind: "email",
    value: "guest-book@example.test",
    purpose: "guest",
  });
  const verified = await verifyOtp(identities, () => 1_000)({
    kind: "email",
    value: "guest-book@example.test",
    purpose: "guest",
    code: requested.otp!,
  });
  const guest = {
    id: verified.identity!.id,
    role: "customer" as const,
    workerIds: [],
    guest: true,
  };
  const upcoming = {
    id: "up",
    workerId: "noa",
    serviceId: "cut",
    ownerId: guest.id,
    status: "booked" as const,
    start: 5_000,
    end: 6_000,
  };
  const historical = { ...upcoming, id: "old", start: 500, end: 800 };
  expect(appointmentAccess(guest, upcoming, 1_000)).toBe("allow");
  expect(appointmentAccess(guest, historical, 1_000)).toBe("hide");

  const repository = new MemoryAppointments();
  await repository.reserve({
    workerId: "noa",
    serviceId: "cut",
    ownerId: guest.id,
    start: 5_000,
    end: 6_000,
  });
  await repository.reserve({
    workerId: "omar",
    serviceId: "cut",
    ownerId: guest.id,
    start: 500,
    end: 800,
  });
  const listed = await listAppointments(repository, () => 1_000)(guest);
  expect(listed).toHaveLength(1);
  expect(listed[0]?.start).toBe(5_000);
});

it("rejects guest booking when the capability is disabled and transfers only upcoming rows", async () => {
  process.env.OTP_DELIVERY = "memory";
  resetOtpLimits();
  let now = 3_000;
  const identities = new MemoryIdentity({ demo: false, clock: () => now });
  const repository = new MemoryAppointments();
  const guestOtp = await requestOtp(identities, () => now, createOtpDelivery())({
    kind: "email",
    value: "visit@example.test",
    purpose: "guest",
  });
  const guest = await verifyOtp(identities, () => now)({
    kind: "email",
    value: "visit@example.test",
    purpose: "guest",
    code: guestOtp.otp!,
  });
  const guestPrincipal = {
    id: guest.identity!.id,
    role: "customer" as const,
    workerIds: [],
    guest: true,
  };
  await expect(
    bookAppointment(
      appointments(),
      catalog(),
      undefined,
      {
        timeZone: async () => "Asia/Jerusalem",
        settings: async () => ({ ...defaultSettings, guestBookingEnabled: false }),
        updateSettings: async (patch) => ({ ...defaultSettings, ...patch }),
      },
      () => Date.parse("2027-01-05T08:00:00Z"),
    )(guestPrincipal, {
      start: Date.parse("2027-01-05T10:00:00Z"),
      serviceId: "cut",
      workerId: "noa",
    }),
  ).rejects.toThrow(Forbidden);

  const upcoming = await repository.reserve({
    workerId: "noa",
    serviceId: "cut",
    ownerId: guest.identity!.id,
    start: 9_000,
    end: 10_000,
  });
  const historical = await repository.reserve({
    workerId: "omar",
    serviceId: "cut",
    ownerId: guest.identity!.id,
    start: 100,
    end: 200,
  });
  const registerOtp = await requestOtp(identities, () => now, createOtpDelivery())({
    kind: "email",
    value: "owner@example.test",
    purpose: "register",
  });
  const registerVerify = await verifyOtp(identities, () => now)({
    kind: "email",
    value: "owner@example.test",
    purpose: "register",
    code: registerOtp.otp!,
  });
  const member = await registerAccount(identities, () => now)({
    password: "long-enough",
    verificationToken: registerVerify.verificationToken,
  });
  const principal = {
    id: member.identity.id,
    role: "customer" as const,
    workerIds: [],
    guest: false,
  };
  const transferOtp = await requestOtp(identities, () => now, createOtpDelivery())({
    kind: "email",
    value: "visit@example.test",
    purpose: "transfer",
  });
  const transferVerify = await verifyOtp(identities, () => now)({
    kind: "email",
    value: "visit@example.test",
    purpose: "transfer",
    code: transferOtp.otp!,
  });
  const moved = await transferGuestAppointments(
    identities,
    repository,
    () => now,
  )(principal, transferVerify.verificationToken!);
  expect(moved.transferred).toEqual([upcoming!.id]);
  expect((await repository.get(upcoming!.id))?.ownerId).toBe(member.identity.id);
  expect((await repository.get(historical!.id))?.ownerId).toBe(guest.identity!.id);
});
