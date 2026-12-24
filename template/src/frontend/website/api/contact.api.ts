import { api } from "@/frontend/lib/api";

export async function fetchContactConfig() {
  return api<{ enabled: boolean }>("/api/contact", { token: null });
}

export async function submitContact(body: {
  name: string;
  email: string;
  message: string;
}) {
  return api<{ delivered: boolean }>("/api/contact", {
    method: "POST",
    token: null,
    body: JSON.stringify(body),
  });
}
