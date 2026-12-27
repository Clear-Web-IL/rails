import { expect, it } from "vitest";
import { validateRuntimeEnv } from "@/src/core/env";
import { redact } from "@/src/core/log";

it("requires DATABASE_URL for a production process", () => {
  expect(() =>
    validateRuntimeEnv({ NODE_ENV: "production" }),
  ).toThrow(/DATABASE_URL/);
  expect(() =>
    validateRuntimeEnv({
      NODE_ENV: "production",
      DATABASE_URL: "postgres://rails:rails@localhost:5433/rails",
    }),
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
