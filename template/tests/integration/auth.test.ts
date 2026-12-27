import { sessionToken } from "../session";
import { expect, it } from "vitest";
import { POST as register } from "../../app/api/auth/register/route";
import { POST as signIn } from "../../app/api/auth/sign-in/route";
import { POST as signOut } from "../../app/api/auth/sign-out/route";
import { POST as recover } from "../../app/api/auth/recover/route";
import { POST as reset } from "../../app/api/auth/reset/route";
import { POST as createAccount } from "../../app/api/auth/accounts/route";
import { GET as session } from "../../app/api/session/route";
import { GET as health } from "../../app/api/health/route";
import { GET as ready } from "../../app/api/ready/route";
import { POST as book } from "../../app/api/appointments/route";
import { GET as ownProfile } from "../../app/api/customers/me/route";
import { verifiedRegisterBody } from "../otp";

const json = (token?: string) => ({
  ...(token ? { Authorization: "Bearer " + token } : {}),
  "Content-Type": "application/json",
});

it("registers, signs in, recovers and rejects denied writes", async () => {
  expect((await health()).status).toBe(200);
  expect((await ready()).status).toBe(200);
  expect(
    (
      await session(
        new Request("http://localhost/api/session", {
          headers: json("nope"),
        }),
      )
    ).status,
  ).toBe(401);

  const created = await register(
    new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: json(),
      body: JSON.stringify(
        await verifiedRegisterBody(
          "new-customer@example.test",
          "long-enough",
          "New Customer",
        ),
      ),
    }),
  );
  expect(created.status).toBe(201);
  const registered = await created.json();
  expect(registered.token).toEqual(expect.any(String));
  expect(registered.principal).toMatchObject({ role: "customer" });

  const profile = await ownProfile(
    new Request("http://localhost/api/customers/me", {
      headers: json(registered.token),
    }),
  );
  expect(profile.status).toBe(200);
  expect(await profile.json()).toMatchObject({ displayName: "New Customer" });

  const signedIn = await signIn(
    new Request("http://localhost/api/auth/sign-in", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({
        email: "new-customer@example.test",
        password: "long-enough",
      }),
    }),
  );
  expect(signedIn.status).toBe(200);
  const sessionBody = await signedIn.json();

  const denied = await book(
    new Request("http://localhost/api/appointments", {
      method: "POST",
      headers: json(sessionBody.token),
      body: JSON.stringify({
        start: "2027-01-12T10:00:00Z",
        serviceId: "cut",
        workerId: "noa",
        ownerId: "someone-else",
        role: "administrator",
      }),
    }),
  );
  expect(denied.status).toBe(201);
  expect(await denied.json()).toMatchObject({
    ownerId: registered.principal.id,
  });

  const recovered = await recover(
    new Request("http://localhost/api/auth/recover", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({ email: "missing@example.test" }),
    }),
  );
  expect(recovered.status).toBe(200);
  const unknown = await recovered.json();
  const knownResponse = await recover(
    new Request("http://localhost/api/auth/recover", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({ email: "new-customer@example.test" }),
    }),
  );
  const known = await knownResponse.json();
  expect(known.message).toBe(unknown.message);
  expect(unknown.recoveryToken).toBeUndefined();

  const resetResponse = await reset(
    new Request("http://localhost/api/auth/reset", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({
        token: known.recoveryToken,
        password: "replacement-password",
      }),
    }),
  );
  expect(resetResponse.status).toBe(200);

  expect(
    (
      await session(
        new Request("http://localhost/api/session", {
          headers: json(sessionBody.token),
        }),
      )
    ).status,
  ).toBe(401);

  const afterReset = await signIn(
    new Request("http://localhost/api/auth/sign-in", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({
        email: "new-customer@example.test",
        password: "replacement-password",
      }),
    }),
  );
  expect(afterReset.status).toBe(200);
  const next = await afterReset.json();
  expect(
    (
      await signOut(
        new Request("http://localhost/api/auth/sign-out", {
          method: "POST",
          headers: json(next.token),
        }),
      )
    ).status,
  ).toBe(204);
  expect(
    (
      await session(
        new Request("http://localhost/api/session", {
          headers: json(next.token),
        }),
      )
    ).status,
  ).toBe(401);
});

it("lets an administrator create a staff account and rejects other roles", async () => {
  const created = await createAccount(
    new Request("http://localhost/api/auth/accounts", {
      method: "POST",
      headers: json(await sessionToken("admin")),
      body: JSON.stringify({
        email: "staff@example.test",
        password: "long-enough",
        role: "worker",
        workerId: "noa",
      }),
    }),
  );
  expect(created.status).toBe(201);

  const customerDenied = await createAccount(
    new Request("http://localhost/api/auth/accounts", {
      method: "POST",
      headers: json(await sessionToken("dana")),
      body: JSON.stringify({
        email: "other@example.test",
        password: "long-enough",
        role: "administrator",
      }),
    }),
  );
  expect(customerDenied.status).toBe(403);

  const missing = await createAccount(
    new Request("http://localhost/api/auth/accounts", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({
        email: "other@example.test",
        password: "long-enough",
        role: "administrator",
      }),
    }),
  );
  expect(missing.status).toBe(401);
});

it("returns stable codes for invalid credentials, short passwords and unknown recovery", async () => {
  const denied = await signIn(
    new Request("http://localhost/api/auth/sign-in", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({
        email: "nobody@example.test",
        password: "long-enough",
      }),
    }),
  );
  expect(denied.status).toBe(401);
  expect(await denied.json()).toMatchObject({ code: "invalid_credentials" });

  const short = await register(
    new Request("http://localhost/api/auth/register", {
      method: "POST",
      headers: json(),
      body: JSON.stringify(
        await verifiedRegisterBody(
          "short-password@example.test",
          "short",
          "Short",
        ),
      ),
    }),
  );
  expect(short.status).toBe(400);
  expect(await short.json()).toMatchObject({
    code: "invalid_password",
    field: "password",
  });

  const recovered = await recover(
    new Request("http://localhost/api/auth/recover", {
      method: "POST",
      headers: json(),
      body: JSON.stringify({ email: "unknown-recovery@example.test" }),
    }),
  );
  expect(recovered.status).toBe(200);
  expect(await recovered.json()).toMatchObject({
    message:
      "If that email is registered, recovery instructions were created.",
  });
});
