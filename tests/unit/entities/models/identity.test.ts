import { expect, it } from "vitest";
import { createUserSchema, userSchema } from "@/src/entities/models/user";
import { principalSchema } from "@/src/entities/models/principal";
import { sessionSchema } from "@/src/entities/models/session";
import { settingsSchema } from "@/src/entities/models/settings";
import { requestOtpSchema } from "@/src/entities/models/otp-challenge";
import { cookieSchema } from "@/src/entities/models/cookie";

it("accepts a customer user and rejects a short password on create", () => {
  expect(
    userSchema.parse({
      id: "dana",
      email: "dana@example.test",
      phone: "",
      displayName: "Dana",
      passwordHash: "hashed",
      guest: false,
    }).displayName,
  ).toBe("Dana");

  expect(() =>
    createUserSchema.parse({
      id: "dana",
      email: "dana@example.test",
      phone: "",
      displayName: "Dana",
      password: "short",
    }),
  ).toThrow();
});

it("accepts session, principal, settings, otp, and cookie models", () => {
  expect(
    sessionSchema.parse({
      id: "session-1",
      userId: "dana",
      expiresAt: Date.parse("2027-01-05T22:00:00.000Z"),
    }).userId,
  ).toBe("dana");

  expect(
    principalSchema.parse({
      id: "dana",
      role: "customer",
      workerIds: [],
      guest: false,
    }).role,
  ).toBe("customer");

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
