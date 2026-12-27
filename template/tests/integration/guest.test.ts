import { sessionToken } from "../session";
import { expect, it } from "vitest";
import { POST as requestOtp } from "../../app/api/auth/otp/request/route";
import { POST as verifyOtp } from "../../app/api/auth/otp/verify/route";
import { POST as book } from "../../app/api/appointments/route";
import { GET as list } from "../../app/api/appointments/route";
import { PATCH as updateSettings } from "../../app/api/settings/route";
import { afterEach } from "vitest";
import { futureSlot } from "../../scripts/example-slot.mjs";

const json = (token?: string) => ({
  ...(token ? { Authorization: "Bearer " + token } : {}),
  "Content-Type": "application/json",
});

async function guestSession(email: string) {
  process.env.OTP_DELIVERY = "memory";
  const requested = await requestOtp(
    new Request("http://localhost/api/auth/otp/request", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({ kind: "email", value: email, purpose: "guest" }),
    }),
  );
  expect(requested.status).toBe(202);
  const body = await requested.json();
  const verified = await verifyOtp(
    new Request("http://localhost/api/auth/otp/verify", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({
        kind: "email",
        value: email,
        purpose: "guest",
        code: body.otp,
      }),
    }),
  );
  expect(verified.status).toBe(200);
  return verified.json() as Promise<{ token: string; principal: { guest: boolean } }>;
}

afterEach(async () => {
  await updateSettings(
    new Request("http://localhost/api/settings", {
      method: "PATCH",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({ guestBookingEnabled: true }),
    }),
  );
});

it("lets a guest book and denies profile access and disabled guest booking", async () => {
  const slot = futureSlot();
  const session = await guestSession("http-guest-" + Date.now() + "@example.test");
  expect(session.principal.guest).toBe(true);

  const registered = await requestOtp(
    new Request("http://localhost/api/auth/otp/request", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({
        kind: "email",
        value: "dana@example.test",
        purpose: "guest",
      }),
    }),
  );
  expect(registered.status).toBe(202);
  const registeredBody = await registered.json();
  const registeredSession = await verifyOtp(
    new Request("http://localhost/api/auth/otp/verify", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({
        kind: "email",
        value: "dana@example.test",
        purpose: "guest",
        code: registeredBody.otp,
      }),
    }),
  );
  expect(registeredSession.status).toBe(200);
  expect(await registeredSession.json()).toMatchObject({
    principal: { id: "dana", role: "customer", guest: false },
  });

  const created = await book(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      headers: json(session.token),
      body: JSON.stringify({
        start: slot.start,
        serviceId: "cut",
        workerId: "noa",
      }),
    }),
  );
  expect(created.status).toBe(201);

  const listed = await list(
    new Request("http://localhost/api/appointments", {
      headers: json(session.token),
    }),
  );
  expect(listed.status).toBe(200);
  expect((await listed.json()).appointments).toHaveLength(1);

  expect(
    (
      await updateSettings(
        new Request("http://localhost/api/settings", {
          method: "PATCH",
          headers: json(await sessionToken("admin")),
          body: JSON.stringify({ guestBookingEnabled: false }),
        }),
      )
    ).status,
  ).toBe(200);

  const denied = await book(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      headers: json(session.token),
      body: JSON.stringify({
        start: slot.start,
        serviceId: "cut",
        workerId: "omar",
      }),
    }),
  );
  expect(denied.status).toBe(403);

  await updateSettings(
    new Request("http://localhost/api/settings", {
      method: "PATCH",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({ guestBookingEnabled: true }),
    }),
  );
});
