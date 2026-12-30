import { api } from "@/frontend/lib/api";
import type { Profile } from "../types/profile";

export async function fetchMyProfile() {
  return api<Profile>("/api/customers/me");
}

export async function updateMyProfile(body: {
  displayName: string;
  phone: string;
}) {
  return api<Profile>("/api/customers/me", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function fetchCustomers() {
  return api<{ profiles: Profile[] }>("/api/customers");
}

export async function updateCustomer(
  id: string,
  body: { displayName: string; phone: string },
) {
  return api<Profile>("/api/customers/" + id, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteCustomer(id: string) {
  return api<Profile>("/api/customers/" + id, { method: "DELETE" });
}
