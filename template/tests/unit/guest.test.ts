import { expect, it } from "vitest";
import { requestOtp } from "@/src/modules/authentication/application/use-cases/request-otp.use-case";
import { verifyOtp } from "@/src/modules/authentication/application/use-cases/verify-otp.use-case";
import { registerAccount } from "@/src/modules/authentication/application/use-cases/register-account.use-case";
import { signInWithPassword } from "@/src/modules/authentication/application/use-cases/sign-in.use-case";
import { addIdentifier } from "@/src/modules/authentication/application/use-cases/add-identifier.use-case";
import { MemoryIdentity } from "@/src/modules/authentication/infrastructure/memory-identity.repository";
import {
  createOtpDelivery,
  resetOtpLimits,
} from "@/src/modules/authentication/infrastructure/otp-delivery";
import {
  OtpUnavailable,
  TooManyRequests,
  Unauthenticated,
} from "@/src/core/errors";

it("lets a guest verify an identifier and signs a registered identifier into the existing account", async () => {
  process.env.OTP_DELIVERY = "memory";
  resetOtpLimits();
  const identities = new MemoryIdentity({ clock: () => 1_000 });
  const requested = await requestOtp(identities, () => 1_000, createOtpDelivery())({
    kind: "email",
    value: "guest@example.test",
    purpose: "guest",
  });
  const verified = await verifyOtp(identities, () => 1_000)({
    kind: "email",
    value: "guest@example.test",
    purpose: "guest",
    code: requested.otp!,
  });
  expect(verified).toMatchObject({ identity: { guest: true, role: "customer" } });

  const registered = await requestOtp(identities, () => 1_000, createOtpDelivery())({
    kind: "email",
    value: "dana@example.test",
    purpose: "guest",
  });
  await expect(
    verifyOtp(identities, () => 1_000)({
      kind: "email",
      value: "dana@example.test",
      purpose: "guest",
      code: registered.otp!,
    }),
  ).resolves.toMatchObject({
    identity: { id: "dana", role: "customer", guest: false },
  });

  const signInOtp = await requestOtp(identities, () => 1_000, createOtpDelivery())({
    kind: "email",
    value: "dana@example.test",
    purpose: "sign-in",
  });
  await expect(
    verifyOtp(identities, () => 1_000)({
      kind: "email",
      value: "dana@example.test",
      purpose: "sign-in",
      code: signInOtp.otp!,
    }),
  ).resolves.toMatchObject({
    identity: { id: "dana", role: "customer", guest: false },
  });

  const unknown = await requestOtp(identities, () => 1_000, createOtpDelivery())({
    kind: "email",
    value: "nobody@example.test",
    purpose: "sign-in",
  });
  await expect(
    verifyOtp(identities, () => 1_000)({
      kind: "email",
      value: "nobody@example.test",
      purpose: "sign-in",
      code: unknown.otp!,
    }),
  ).rejects.toThrow(Unauthenticated);
  expect(
    await identities.findByIdentifier("email", "nobody@example.test"),
  ).toBeNull();
});

it("registers with a verified identifier and signs in with a password", async () => {
  process.env.OTP_DELIVERY = "memory";
  resetOtpLimits();
  const identities = new MemoryIdentity({ clock: () => 2_000 });
  const requested = await requestOtp(identities, () => 2_000, createOtpDelivery())({
    kind: "phone",
    value: "0501234567",
    purpose: "register",
  });
  const verified = await verifyOtp(identities, () => 2_000)({
    kind: "phone",
    value: "0501234567",
    purpose: "register",
    code: requested.otp!,
  });
  const created = await registerAccount(identities, () => 2_000)({
    password: "long-enough",
    verificationToken: verified.verificationToken,
  });
  expect(created.identity.guest).toBe(false);
  await expect(
    signInWithPassword(identities, () => 2_000)("+0501234567", "long-enough"),
  ).resolves.toMatchObject({ identity: { id: created.identity.id } });
  await expect(
    verifyOtp(identities, () => 2_000)({
      kind: "phone",
      value: "0501234567",
      purpose: "guest",
      code: "000000",
    }),
  ).rejects.toMatchObject({ code: "otp_invalid" });
});

it("adds a second identifier only after independent verification", async () => {
  process.env.OTP_DELIVERY = "memory";
  resetOtpLimits();
  const now = 3_000;
  const identities = new MemoryIdentity({ clock: () => now });
  const registerOtp = await requestOtp(identities, () => now, createOtpDelivery())({
    kind: "email",
    value: "member@example.test",
    purpose: "register",
  });
  const registerVerify = await verifyOtp(identities, () => now)({
    kind: "email",
    value: "member@example.test",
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
  const addOtp = await requestOtp(identities, () => now, createOtpDelivery())({
    kind: "phone",
    value: "0509876543",
    purpose: "add-identifier",
  });
  const addVerify = await verifyOtp(identities, () => now)({
    kind: "phone",
    value: "0509876543",
    purpose: "add-identifier",
    code: addOtp.otp!,
  });
  await addIdentifier(identities, () => now)(
    principal,
    addVerify.verificationToken!,
  );
  await expect(
    signInWithPassword(identities, () => now)("0509876543", "long-enough"),
  ).resolves.toMatchObject({ identity: { id: member.identity.id } });
});

it("rejects OTP when delivery is unset, rate-limits repeats and anonymizes expired guests", async () => {
  resetOtpLimits();
  const identities = new MemoryIdentity({ clock: () => 4_000 });
  delete process.env.OTP_DELIVERY;
  await expect(
    requestOtp(identities, () => 4_000, createOtpDelivery())({
      kind: "email",
      value: "closed@example.test",
      purpose: "guest",
    }),
  ).rejects.toThrow(OtpUnavailable);

  process.env.OTP_DELIVERY = "memory";
  const delivery = createOtpDelivery();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await requestOtp(identities, () => 4_000, delivery)({
      kind: "email",
      value: "limit@example.test",
      purpose: "register",
      key: "limit",
    });
  }
  await expect(
    requestOtp(identities, () => 4_000, delivery)({
      kind: "email",
      value: "limit@example.test",
      purpose: "register",
      key: "limit",
    }),
  ).rejects.toThrow(TooManyRequests);

  resetOtpLimits();
  const guestOtp = await requestOtp(identities, () => 4_000, createOtpDelivery())({
    kind: "email",
    value: "retain@example.test",
    purpose: "guest",
  });
  await verifyOtp(identities, () => 4_000)({
    kind: "email",
    value: "retain@example.test",
    purpose: "guest",
    code: guestOtp.otp!,
  });
  const later = 4_000 + 31 * 24 * 60 * 60 * 1000;
  await requestOtp(identities, () => later, createOtpDelivery())({
    kind: "email",
    value: "other@example.test",
    purpose: "register",
  });
  expect(await identities.findByIdentifier("email", "retain@example.test")).toBeNull();
});
