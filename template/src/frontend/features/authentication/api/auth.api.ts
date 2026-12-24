import { api } from "@/frontend/lib/api";

export async function fetchAuthConfig() {
  return api<{ demoAuth: boolean }>("/api/auth/config", { token: null });
}

export async function signInWithPassword(identifier: string, password: string) {
  return api<{ token: string }>("/api/auth/sign-in", {
    method: "POST",
    token: null,
    body: JSON.stringify({ identifier, password }),
  });
}

export async function requestOtp(body: {
  kind: "email" | "phone";
  value: string;
  purpose: "guest" | "register" | "add-identifier" | "transfer";
}) {
  return api<{ message: string; otp?: string }>("/api/auth/otp/request", {
    method: "POST",
    token: null,
    body: JSON.stringify(body),
  });
}

export async function verifyOtp(body: {
  kind: "email" | "phone";
  value: string;
  purpose: "guest" | "register" | "add-identifier" | "transfer";
  code: string;
}) {
  return api<{ token?: string; verificationToken?: string }>(
    "/api/auth/otp/verify",
    {
      method: "POST",
      token: null,
      body: JSON.stringify(body),
    },
  );
}

export async function registerAccount(body: {
  email?: string;
  identifier?: string;
  password: string;
  displayName: string;
  verificationToken: string;
}) {
  return api<{ token: string }>("/api/auth/register", {
    method: "POST",
    token: null,
    body: JSON.stringify(body),
  });
}

export async function addIdentifier(verificationToken: string) {
  return api<{ kind: string; value: string }>("/api/auth/identifiers", {
    method: "POST",
    body: JSON.stringify({ verificationToken }),
  });
}

export async function transferGuestAppointments(verificationToken: string) {
  return api<{ transferred: string[] }>("/api/auth/guest/transfer", {
    method: "POST",
    body: JSON.stringify({ verificationToken }),
  });
}

export async function recoverAccount(email: string) {
  return api("/api/auth/recover", {
    method: "POST",
    token: null,
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token: string, password: string) {
  return api("/api/auth/reset", {
    method: "POST",
    token: null,
    body: JSON.stringify({ token, password }),
  });
}
