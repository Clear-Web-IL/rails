export async function verifiedRegisterBody(
  email: string,
  password: string,
  displayName?: string,
) {
  process.env.OTP_DELIVERY = "memory";
  const { POST: requestOtp } = await import("../app/api/auth/otp/request/route");
  const { POST: verifyOtp } = await import("../app/api/auth/otp/verify/route");
  const requested = await requestOtp(
    new Request("http://localhost/api/auth/otp/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "email", value: email, purpose: "register" }),
    }),
  );
  const body = await requested.json();
  const verified = await verifyOtp(
    new Request("http://localhost/api/auth/otp/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "email",
        value: email,
        purpose: "register",
        code: body.otp,
      }),
    }),
  );
  const verifiedBody = await verified.json();
  return {
    email,
    password,
    displayName,
    verificationToken: verifiedBody.verificationToken as string,
  };
}
