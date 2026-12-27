import { expect, it, vi } from "vitest";
import { api, ApiError } from "@/frontend/lib/api";
import { localizeApiError } from "@/frontend/lib/errors";

it("reads the stable error code from a failed response", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json(
        { error: "That time has already passed.", code: "past_start" },
        { status: 400 },
      ),
    ),
  );
  await expect(api("/api/appointments")).rejects.toMatchObject({
    status: 400,
    code: "past_start",
  });
  vi.unstubAllGlobals();
});

it("treats a network failure as a safe client error", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }),
  );
  await expect(api("/api/services")).rejects.toBeInstanceOf(ApiError);
  await expect(api("/api/services")).rejects.toMatchObject({
    status: 0,
    code: "network",
  });
  vi.unstubAllGlobals();
});

it("falls back when the error code is unknown", () => {
  const t = (key: string) => key;
  expect(
    localizeApiError(
      { message: "Invalid booking", code: "not_a_real_code" },
      t as never,
    ),
  ).toBe("error");
});

it("treats a timeout as a safe client error", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new DOMException("Aborted", "AbortError");
    }),
  );
  await expect(api("/api/services")).rejects.toMatchObject({
    status: 0,
    code: "timeout",
  });
  vi.unstubAllGlobals();
});

it("treats a malformed success body as a client error", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("not-json", { status: 200 })),
  );
  await expect(api("/api/services")).rejects.toMatchObject({
    code: "malformed",
  });
  vi.unstubAllGlobals();
});

it("reads the unavailable code from a 503 response", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ ready: false, code: "unavailable" }, { status: 503 }),
    ),
  );
  await expect(api("/api/ready")).rejects.toMatchObject({
    status: 503,
    code: "unavailable",
  });
  vi.unstubAllGlobals();
});
