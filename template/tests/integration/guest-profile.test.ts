import { expect, it } from "vitest";
import { GET as ownProfile } from "../../app/api/customers/me/route";
import { POST as requestOtp } from "../../app/api/auth/otp/request/route";
import { POST as verifyOtp } from "../../app/api/auth/otp/verify/route";

const json = (token?: string) => ({
  ...(token ? { Authorization: "Bearer " + token } : {}),
  "Content-Type": "application/json",
});

it("denies customer profiles to a verified guest", async () => {
  process.env.OTP_DELIVERY = "memory";
  const email = "guest-profile-" + Date.now() + "@example.test";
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
  const session = (await verified.json()) as { token: string };
  const profile = await ownProfile(
    new Request("http://localhost/api/customers/me", {
      headers: json(session.token),
    }),
  );
  expect(profile.status).toBe(403);
});
