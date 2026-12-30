import { api } from "@/frontend/lib/api";
import type {
  Appointment,
  CapabilitySettings,
  Slot,
} from "../types/appointment";

export async function fetchSettings() {
  return api<CapabilitySettings>("/api/settings", { token: null });
}

export async function updateSettings(body: CapabilitySettings) {
  return api<CapabilitySettings>("/api/settings", {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function fetchAvailability(query: {
  serviceId: string;
  workerId: string;
  date: string;
  excludeAppointmentId?: string;
}) {
  const params = new URLSearchParams({
    serviceId: query.serviceId,
    workerId: query.workerId,
    date: query.date,
  });
  if (query.excludeAppointmentId) {
    params.set("excludeAppointmentId", query.excludeAppointmentId);
  }
  return api<{ slots: Slot[] }>("/api/availability?" + params.toString(), {
    token: query.excludeAppointmentId ? undefined : null,
  });
}

export async function bookAppointment(body: {
  start: string;
  serviceId: string;
  workerId: string;
}) {
  return api<Appointment>("/api/appointments", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function fetchAppointments() {
  return api<{ appointments: Appointment[] }>("/api/appointments");
}

export async function fetchAppointment(id: string) {
  return api<Appointment>("/api/appointments/" + id);
}

export async function cancelAppointment(id: string) {
  return api<Appointment>("/api/appointments/" + id + "/cancel", { method: "POST" });
}

export async function moveAppointment(id: string, start: string) {
  return api<Appointment>("/api/appointments/" + id, {
    method: "PATCH",
    body: JSON.stringify({ start }),
  });
}

export async function fetchSchedule(workerId: string, date: string) {
  return api<{ appointments: Appointment[] }>(
    "/api/schedules/" +
      encodeURIComponent(workerId) +
      "/appointments?from=" +
      encodeURIComponent(date) +
      "&to=" +
      encodeURIComponent(date),
  );
}
