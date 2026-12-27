import { api } from "@/frontend/lib/api";
import type { Service } from "../types/service";

export async function fetchServices() {
  return api<{ timeZone: string; services: Service[] }>("/api/services", {
    token: null,
  });
}

export async function createService(body: {
  names: { en: string; he?: string };
  durationMinutes: number;
  price?: number;
  image?: string;
  description?: string;
}) {
  return api<Service>("/api/services", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateService(
  id: string,
  body: {
    names: { en: string; he: string };
    durationMinutes: number;
    price: number;
    image: string;
    description: string;
  },
) {
  return api("/api/services/" + id, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteService(id: string) {
  return api<Service>("/api/services/" + id, { method: "DELETE" });
}
