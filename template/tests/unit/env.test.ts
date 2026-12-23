import { expect, it } from "vitest";
import { demoAuthEnabled, validateRuntimeEnv } from "@/src/core/env";
import { redact } from "@/src/core/log";

it("enables demo authentication outside production unless DEMO_AUTH overrides it", () => {
  expect(demoAuthEnabled({ NODE_ENV: "development" })).toBe(true);
  expect(demoAuthEnabled({ NODE_ENV: "test" })).toBe(true);
  expect(demoAuthEnabled({ NODE_ENV: "production" })).toBe(false);
  expect(demoAuthEnabled({ NODE_ENV: "production", DEMO_AUTH: "1" })).toBe(true);
  expect(demoAuthEnabled({ NODE_ENV: "development", DEMO_AUTH: "0" })).toBe(
    false,
  );
});

it("requires DATABASE_URL for a production process that disables demo credentials", () => {
  expect(() =>
    validateRuntimeEnv({ NODE_ENV: "production" }),
  ).toThrow(/DATABASE_URL/);
  expect(() =>
    validateRuntimeEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://rails:rails@localhost:5433/rails",
    }),
  ).not.toThrow();
  expect(() =>
    validateRuntimeEnv({ NODE_ENV: "production", DEMO_AUTH: "1" }),
  ).not.toThrow();
  expect(() => validateRuntimeEnv({ NODE_ENV: "test" })).not.toThrow();
});

it("redacts secrets from structured log fields", () => {
  expect(
    redact({
      event: "sign_in",
      password: "secret",
      token: "abc",
      authorization: "Bearer abc",
      email: "dana@example.test",
    }),
  ).toEqual({
    event: "sign_in",
    password: "[redacted]",
    token: "[redacted]",
    authorization: "[redacted]",
    email: "dana@example.test",
  });
});
