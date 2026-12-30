import { expect, it } from "vitest";
import {
  accountSchema,
  createAccountSchema,
  createGuestAccountSchema,
} from "@/src/entities/models/account";
import { principalSchema } from "@/src/entities/models/principal";
import { sessionSchema } from "@/src/entities/models/session";
import { settingsSchema } from "@/src/entities/models/settings";
import { requestOtpSchema } from "@/src/entities/models/otp-challenge";
import { cookieSchema } from "@/src/entities/models/cookie";

const createdAt = Date.parse("2027-01-01T00:00:00.000Z");

it("accepts a registered account and a guest account", () => {
  expect(
    accountSchema.parse({
      id: "dana",
      email: "dana@example.test",
      phone: "",
      displayName: "Dana",
      passwordHash: "hashed",
      guest: false,
      roles: ["customer"],
      createdAt,
    }).displayName,
  ).toBe("Dana");

  expect(
    accountSchema.parse({
      id: "guest-1",
      email: "",
      phone: "0500000000",
      displayName: "Guest",
      passwordHash: null,
      guest: true,
      roles: ["customer"],
      createdAt,
    }).guest,
  ).toBe(true);
});

it.each([["worker"], ["administrator"], ["customer", "worker"]])(
  "rejects guest staff roles (%s)",
  (...roles) => {
    expect(accountSchema.safeParse({
      id: "guest",
      email: "guest@example.test",
      phone: "",
      displayName: "Guest",
      guest: true,
      passwordHash: null,
      roles,
      createdAt,
    }).success).toBe(false);
    expect(principalSchema.safeParse({
      id: "guest",
      guest: true,
      roles,
      workerIds: [],
    }).success).toBe(false);
  },
);

it("rejects a short password and a guest with a password hash", () => {
  expect(() =>
    createAccountSchema.parse({
      email: "dana@example.test",
      phone: "",
      displayName: "Dana",
      password: "short",
    }),
  ).toThrow();

  expect(() =>
    createGuestAccountSchema.parse({
      email: "",
      phone: "",
      displayName: "Guest",
    }),
  ).toThrow();

  expect(() =>
    createAccountSchema.parse({
      email: "dana@example.test",
      phone: "0500000000",
      displayName: "Dana",
      password: "password1",
    }),
  ).toThrow();

  expect(
    createAccountSchema.parse({
      email: "Dana@example.test",
      phone: "",
      displayName: "Dana",
      password: "password1",
    }).email,
  ).toBe("dana@example.test");

  expect(() =>
    accountSchema.parse({
      id: "dana",
      email: "not-an-email",
      phone: "",
      displayName: "Dana",
      passwordHash: "hashed",
      guest: false,
      roles: ["customer"],
      createdAt,
    }),
  ).toThrow();

  expect(() =>
    accountSchema.parse({
      id: "guest-1",
      email: "guest@example.test",
      phone: "",
      displayName: "Guest",
      passwordHash: "hashed",
      guest: true,
      roles: ["customer"],
      createdAt,
    }),
  ).toThrow();
});

it("accepts session, principal, settings, otp, and cookie models", () => {
  expect(
    sessionSchema.parse({
      id: "session-1",
      accountId: "dana",
      expiresAt: Date.parse("2027-01-05T22:00:00.000Z"),
    }).accountId,
  ).toBe("dana");

  expect(
    principalSchema.parse({
      id: "omar",
      roles: ["worker", "administrator"],
      workerIds: ["omar"],
      guest: false,
    }).roles,
  ).toEqual(["worker", "administrator"]);

  expect(
    settingsSchema.parse({
      timeZone: "Asia/Jerusalem",
      bookingEnabled: true,
      cancellationEnabled: true,
      rescheduleEnabled: true,
      changeCutoffMinutes: 0,
      workerMode: "multiple",
      guestBookingEnabled: true,
      guestRetentionDays: 30,
    }).timeZone,
  ).toBe("Asia/Jerusalem");

  expect(
    requestOtpSchema.parse({
      kind: "email",
      value: "dana@example.test",
      purpose: "guest",
    }).purpose,
  ).toBe("guest");

  expect(() =>
    requestOtpSchema.parse({
      kind: "email",
      value: "not-an-email",
      purpose: "guest",
    }),
  ).toThrow();

  expect(
    cookieSchema.parse({
      name: "session",
      value: "token",
      attributes: { httpOnly: true, sameSite: "lax" },
    }).name,
  ).toBe("session");
});
