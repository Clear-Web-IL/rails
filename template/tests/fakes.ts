import type { AppointmentsRepository } from "../src/application/repositories/appointments.repository.interface";
import type { CatalogRepository } from "../src/application/repositories/catalog.repository.interface";
import { namedWorker } from "../src/entities/models/schedule";
import type { Principal } from "../src/entities/models/principal";

export const dana: Principal = { id: "dana", role: "customer", workerIds: [] };
export const yael: Principal = { id: "yael", role: "customer", workerIds: [] };
export const noaStaff: Principal = {
  id: "noa-staff",
  role: "worker",
  workerIds: ["noa"],
};
export const omarStaff: Principal = {
  id: "omar-staff",
  role: "worker",
  workerIds: ["omar"],
};
export const admin: Principal = {
  id: "admin",
  role: "administrator",
  workerIds: [],
};

const hours = [
  { weekday: 2 as const, startMinute: 9 * 60, endMinute: 17 * 60 },
];

export function catalog(
  overrides: Partial<CatalogRepository> = {},
): CatalogRepository {
  return {
    timeZone: async () => "Asia/Jerusalem",
    listServices: async () => [
      { id: "cut", name: "Cut", durationMinutes: 30 },
    ],
    listWorkers: async () => [namedWorker("noa", "Noa", hours)],
    getService: async (id) =>
      id === "cut" ? { id: "cut", name: "Cut", durationMinutes: 30 } : null,
    getWorker: async (id) =>
      id === "noa" ? namedWorker("noa", "Noa", hours) : null,
    updateService: async () => null,
    updateServiceDuration: async () => null,
    replaceWorkerHours: async () => null,
    ...overrides,
  };
}

export function appointments(
  overrides: Partial<AppointmentsRepository> = {},
): AppointmentsRepository {
  return {
    reserve: async () => null,
    list: async () => [],
    listOwned: async () => [],
    listAssigned: async () => [],
    listAll: async () => [],
    listSchedule: async () => [],
    get: async () => null,
    cancel: async () => null,
    reschedule: async () => null,
    ...overrides,
  };
}

export const hoursForNoa = hours;
