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

  expect(
    cookieSchema.parse({
      name: "session",
      value: "token",
      attributes: { httpOnly: true, sameSite: "lax" },
    }).name,
  ).toBe("session");
});
