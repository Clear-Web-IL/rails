import { api } from "@/frontend/lib/api";

export async function fetchAuthConfig() {
  return api<{ demoAuth: boolean }>("/api/auth/config", { token: null });
}

export async function signInWithPassword(email: string, password: string) {
  return api<{ token: string }>("/api/auth/sign-in", {
    method: "POST",
    token: null,
    body: JSON.stringify({ email, password }),
  });
}

export async function registerAccount(body: {
  email: string;
  password: string;
  displayName: string;
}) {
  return api<{ token: string }>("/api/auth/register", {
    method: "POST",
    token: null,
    body: JSON.stringify(body),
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
