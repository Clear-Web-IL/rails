import { expect, it, vi } from "vitest";
import { errorResponse } from "../../app/api/errors";
import {
  ChangeRejected,
  InvalidAccount,
  InvalidBooking,
  PastStart,
  Unauthenticated,
} from "@/src/core/errors";
import { GET as ready } from "../../app/api/ready/route";

it("maps known failures to a stable code and safe message", async () => {
  const past = errorResponse(new PastStart(), "Invalid booking");
  expect(past.status).toBe(400);
  expect(await past.json()).toEqual({
    error: "That time has already passed.",
    code: "past_start",
  });

  const account = errorResponse(
    new InvalidAccount("invalid_password", "password"),
    "Invalid account",
  );
  expect(account.status).toBe(400);
  expect(await account.json()).toEqual({
    error: "Invalid account",
    code: "invalid_password",
    field: "password",
  });
});

it("returns a safe unexpected failure without leaking internals", async () => {
  const response = errorResponse(
    new Error("DATABASE_URL=postgres://secret"),
    "Invalid booking",
  );
  expect(response.status).toBe(500);
  const body = await response.json();
  expect(body).toEqual({ error: "Request failed", code: "unexpected" });
  expect(JSON.stringify(body)).not.toContain("secret");
});

it("maps module-owned codes instead of English route messages", async () => {
  const disabled = errorResponse(
    new InvalidBooking("booking_disabled"),
    "Invalid booking",
  );
  expect(disabled.status).toBe(400);
  expect(await disabled.json()).toMatchObject({ code: "booking_disabled" });

  const credentials = errorResponse(
    new Unauthenticated("invalid_credentials"),
    "Invalid account",
  );
  expect(credentials.status).toBe(401);
  expect(await credentials.json()).toMatchObject({
    code: "invalid_credentials",
  });

  const cancelled = errorResponse(
    new ChangeRejected("cancel_rejected"),
    "Invalid cancellation",
    "Cancellation rejected",
  );
  expect(cancelled.status).toBe(409);
  expect(await cancelled.json()).toMatchObject({ code: "cancel_rejected" });
});

it("returns a safe unavailable code when readiness fails", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("DATABASE_URL", "");
  try {
    const response = await ready();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      ready: false,
      code: "unavailable",
    });
  } finally {
    vi.unstubAllEnvs();
  }
});
