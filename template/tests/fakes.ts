import type { AppointmentsRepository } from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";
import type { BookingCatalog } from "@/src/modules/appointment-management/application/repositories/booking-catalog.interface";
import {
  defaultSettings,
  type BusinessConfig,
} from "@/src/core/config";
import type { Principal } from "@/src/modules/authentication/public";
import { namedService } from "@/src/modules/service-management/entities/service";
import type { ServiceRepository } from "@/src/modules/service-management/public";
import { namedWorker } from "@/src/modules/worker-management/entities/hours";
import type { WorkerRepository } from "@/src/modules/worker-management/public";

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
  overrides: Partial<BookingCatalog> = {},
): BookingCatalog {
  return {
    timeZone: async () => "Asia/Jerusalem",
    getService: async (id) =>
      id === "cut" ? { id: "cut", durationMinutes: 30 } : null,
    getWorker: async (id) => (id === "noa" ? { id: "noa", hours } : null),
    listWorkers: async () => [{ id: "noa", hours }],
    ...overrides,
  };
}

export function services(
  overrides: Partial<ServiceRepository> = {},
): ServiceRepository {
  return {
    listServices: async () => [
      namedService("cut", "Cut", 30, { he: "תספורת" }),
    ],
    getService: async (id) =>
      id === "cut" ? namedService("cut", "Cut", 30, { he: "תספורת" }) : null,
    createService: async (service) =>
      namedService(
        service.id,
        service.names.en,
        service.durationMinutes,
        service.names,
        service,
      ),
    updateService: async () => null,
    updateServiceDuration: async () => null,
    deleteService: async () => false,
    ...overrides,
  };
}

export function workers(
  overrides: Partial<WorkerRepository> = {},
): WorkerRepository {
  return {
    listWorkers: async () => [namedWorker("noa", "Noa", hours)],
    getWorker: async (id) =>
      id === "noa" ? namedWorker("noa", "Noa", hours) : null,
    createWorker: async (worker) =>
      namedWorker(worker.id, worker.names.en, [], worker.names, worker),
    updateWorker: async () => null,
    replaceWorkerHours: async () => null,
    deleteWorker: async () => false,
    ...overrides,
  };
}

export function config(
  overrides: Partial<BusinessConfig> = {},
): BusinessConfig {
  return {
    timeZone: async () => "Asia/Jerusalem",
    settings: async () => ({ ...defaultSettings }),
    updateSettings: async (patch) => ({ ...defaultSettings, ...patch }),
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
    transferOwner: async () => null,
    ...overrides,
  };
}

export const hoursForNoa = hours;
