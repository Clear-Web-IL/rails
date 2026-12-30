import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { GET as getAppointment } from "@/app/api/appointments/[id]/route";
import { POST as signIn } from "@/app/api/auth/sign-in/route";
import { POST as signOut } from "@/app/api/auth/sign-out/route";
import { GET as getAvailability } from "@/app/api/availability/route";
import { getInjection } from "@/di/container";
import { SESSION_TTL_MS } from "@/src/entities/models/session";

const origin = "https://booking.example.test";
const now = Date.parse("2027-01-05T06:00:00Z");
const password = "test-customer-password";
const serviceId = "cut";
const workerId = "noa";
const availabilityPath = `/api/availability?serviceId=${serviceId}&workerId=${workerId}&date=2027-01-05`;

beforeEach(() => vi.spyOn(Date, "now").mockReturnValue(now));
afterEach(() => vi.restoreAllMocks());

function request(path: string, method = "GET", cookie?: string, body?: unknown) {
  const headers = new Headers();
  if (method === "POST") headers.set("origin", origin);
  if (cookie) headers.set("cookie", cookie);
  if (body !== undefined) headers.set("content-type", "application/json");
  return new NextRequest(`${origin}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function customer(contact: { email: string; phone: string }) {
  return getInjection("IAccountsRepository").create({
    ...contact,
    displayName: "Test customer",
    guest: false,
    roles: ["customer"],
    passwordHash: await getInjection("IPasswordHasher").hash(password),
    createdAt: now,
  });
}

async function login(account: Awaited<ReturnType<typeof customer>>) {
  const contact = account.email ? { email: account.email } : { phone: account.phone };
  const response = await signIn(request("/api/auth/sign-in", "POST", undefined, {
    ...contact,
    password,
  }));
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toStrictEqual({
    principal: { id: account.id, roles: ["customer"], workerIds: [], guest: false },
  });
  const setCookie = response.headers.get("set-cookie") ?? "";
  expect(setCookie).toMatch(/; HttpOnly/i);
  expect(setCookie).toMatch(/; Secure/i);
  expect(setCookie).toMatch(/; SameSite=lax/i);
  expect(setCookie).toMatch(/; Path=\//i);
  expect(setCookie).toContain(`Expires=${new Date(now + SESSION_TTL_MS).toUTCString()}`);
  const [cookie] = setCookie.split(";");
  const [session] = await getInjection("ISessionsRepository").listByAccountId(account.id);
  expect(cookie).toBe(`rails_session=${session.id}`);
  expect(session.expiresAt).toBe(now + SESSION_TTL_MS);
  return cookie;
}

function confirm(id: string, cookie?: string) {
  return getAppointment(request(`/api/appointments/${id}`, "GET", cookie), {
    params: Promise.resolve({ id }),
  });
}

it("lists availability, books a slot once, reloads confirmation, and revokes sessions", async () => {
  const open = await getAvailability(request(availabilityPath));
  expect(open.status).toBe(200);
  const { slots } = await open.json();
  const [first, second] = slots;
  expect(first).toStrictEqual({
    start: Date.parse("2027-01-05T07:00:00Z"),
    end: Date.parse("2027-01-05T07:30:00Z"),
  });

  const [a, b] = await Promise.all([
    customer({ email: "route-customer@example.test", phone: "" }),
    customer({ email: "", phone: "0501234567" }),
  ]);
  const cookies = await Promise.all([login(a), login(b)]);
  // Simulate Next evaluating the booking route in a separate module graph.
  vi.resetModules();
  const { POST: createAppointment } = await import("@/app/api/appointments/route");
  const bookingInput = { serviceId, workerId, start: first.start };
  const postBooking = (cookie?: string, body: unknown = bookingInput) =>
    createAppointment(request("/api/appointments", "POST", cookie, body));

  expect((await postBooking()).status).toBe(401);
  expect((await postBooking(cookies[0], { ...bookingInput, ownerId: b.id })).status).toBe(400);

  const attempts = await Promise.all(cookies.map((cookie) => postBooking(cookie)));
  expect(attempts.map(({ status }) => status).sort()).toEqual([201, 409]);
  const winner = attempts.findIndex(({ status }) => status === 201);
  const winningCookie = cookies[winner];
  const losingCookie = cookies[1 - winner];
  const booking = await attempts[winner].json();
  expect(booking).toStrictEqual({
    id: expect.any(String),
    ...bookingInput,
    end: first.end,
    status: "booked",
  });
  const stored = await getInjection("IAppointmentsRepository").getById(booking.id);
  expect(stored?.ownerId).toBe([a, b][winner].id);

  const confirmation = await confirm(booking.id, winningCookie);
  expect(confirmation.status).toBe(200);
  expect(confirmation.headers.get("cache-control")).toBe("no-store");
  expect(await confirmation.json()).toStrictEqual(booking);
  expect((await confirm(booking.id, losingCookie)).status).toBe(403);
  expect((await confirm(booking.id)).status).toBe(401);
  expect((await confirm("missing", winningCookie)).status).toBe(404);
  const refreshed = await getAvailability(request(availabilityPath));
  expect((await refreshed.json()).slots[0]).toStrictEqual(second);

  const logout = await signOut(request("/api/auth/sign-out", "POST", winningCookie));
  expect(logout.status).toBe(204);
  expect(await logout.text()).toBe("");
  expect(logout.headers.get("set-cookie")).toMatch(/^rails_session=;.*Max-Age=0/i);
  expect((await confirm(booking.id, winningCookie)).status).toBe(401);
  expect((await signOut(request("/api/auth/sign-out", "POST", winningCookie))).status).toBe(204);

  vi.spyOn(Date, "now").mockReturnValue(now + SESSION_TTL_MS);
  expect((await confirm(booking.id, losingCookie)).status).toBe(401);
});

it("maps route input errors and keeps unexpected failures generic", async () => {
  expect((await getAvailability(request(`${availabilityPath.slice(0, -2)}32`))).status).toBe(400);
  expect((await getAvailability(request(availabilityPath.replace("workerId=noa", "workerId=missing")))).status).toBe(404);
  const malformedJson = new NextRequest(`${origin}/api/auth/sign-in`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{",
  });
  expect((await signIn(malformedJson)).status).toBe(400);
  expect((await signIn(request("/api/auth/sign-in", "POST", undefined, {
    email: "someone@example.test", phone: "0501234567", password,
  }))).status).toBe(400);
  const rejectedLogin = await signIn(request("/api/auth/sign-in", "POST", undefined, {
    email: "someone@example.test", password,
  }));
  expect(rejectedLogin.status).toBe(401);
  expect(rejectedLogin.headers.has("set-cookie")).toBe(false);

  const crossOriginRequest = request("/api/auth/sign-out", "POST");
  crossOriginRequest.headers.set("origin", "https://other.example.test");
  expect((await signOut(crossOriginRequest)).status).toBe(403);

  const rewrittenUrl = new NextRequest("http://localhost:3107/api/auth/sign-out", {
    method: "POST",
    headers: { host: "127.0.0.1:3107", origin: "http://127.0.0.1:3107" },
  });
  expect((await signOut(rewrittenUrl)).status).toBe(204);

  vi.spyOn(getInjection("IServicesRepository"), "getById").mockRejectedValueOnce(new Error("internal detail"));
  const failure = await getAvailability(request(availabilityPath));
  expect(failure.status).toBe(500);
  expect(await failure.json()).toStrictEqual({ error: "Unexpected error" });
});
