import { api } from "@/frontend/lib/api";
import type { Hours, Worker } from "../types/worker";

export async function fetchWorkers() {
  return api<{ workers: Worker[] }>("/api/workers", { token: null });
}

export async function createWorker(body: {
  names: { en: string; he?: string };
  phone?: string;
  image?: string;
  bio?: string;
}) {
  return api<Worker>("/api/workers", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateWorker(
  id: string,
  body: {
    names: { en: string; he: string };
    phone: string;
    image: string;
    bio: string;
  },
) {
  return api("/api/workers/" + id, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function updateWorkerHours(id: string, hours: Hours[]) {
  return api("/api/workers/" + id + "/hours", {
    method: "PUT",
    body: JSON.stringify({ hours }),
  });
}

export async function deleteWorker(id: string) {
  return api<Worker>("/api/workers/" + id, { method: "DELETE" });
}
