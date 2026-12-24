import { api } from "@/frontend/lib/api";
import type { Service } from "../types/service";

export async function fetchServices() {
  return api<{ timeZone: string; services: Service[] }>("/api/services", {
    token: null,
  });
}

export async function updateService(
  id: string,
  body: { names: { en: string; he: string }; durationMinutes: number },
) {
  return api("/api/services/" + id, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}
