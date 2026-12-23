import { createContainer } from "@evyweb/ioctopus";
import { connectDatabase, type Database } from "@/src/composition/db/connection";
import { MemoryAppointments } from "@/src/modules/appointment-management/infrastructure/memory-appointments.repository";
import { PostgresAppointments } from "@/src/modules/appointment-management/infrastructure/postgres-appointments.repository";
import { MemoryCustomers } from "@/src/modules/customer-management/infrastructure/memory-customer.repository";
import { PostgresCustomers } from "@/src/modules/customer-management/infrastructure/postgres-customer.repository";
import { MemoryIdentity } from "@/src/modules/authentication/infrastructure/memory-identity.repository";
import { PostgresIdentity } from "@/src/modules/authentication/infrastructure/postgres-identity.repository";
import { MemoryServices } from "@/src/modules/service-management/infrastructure/memory-service.repository";
import { PostgresServices } from "@/src/modules/service-management/infrastructure/postgres-service.repository";
import { MemoryAssignments } from "@/src/modules/worker-management/infrastructure/memory-assignment.repository";
import { MemoryWorkers } from "@/src/modules/worker-management/infrastructure/memory-worker.repository";
import { PostgresAssignments } from "@/src/modules/worker-management/infrastructure/postgres-assignment.repository";
import { PostgresWorkers } from "@/src/modules/worker-management/infrastructure/postgres-worker.repository";
import { demoAuthEnabled, validateRuntimeEnv } from "@/src/core/env";
import { appointmentsModule } from "@/src/composition/appointments.module";
import { barbershop } from "@/src/composition/barbershop";
import {
  MemoryBusinessConfig,
  PostgresBusinessConfig,
} from "@/src/composition/business-config";
import { ComposedBookingCatalog } from "@/src/composition/booking-catalog";
import type { Registry } from "@/src/composition/types";

let database: Database | undefined;
let app: ReturnType<typeof compose> | undefined;
let currentClock: Registry["clock"] = Date.now;
const clock: Registry["clock"] = () => currentClock();

export type ComposeOptions = {
  appointments?: Registry["repository"];
  services?: Registry["services"];
  workers?: Registry["workers"];
  assignments?: Registry["assignments"];
  identity?: Registry["identity"];
  customers?: Registry["customers"];
  config?: Registry["config"];
  catalog?: Registry["catalog"];
  clock?: Registry["clock"];
};

function defaultAdapters(): Required<
  Omit<ComposeOptions, "clock" | "catalog">
> {
  validateRuntimeEnv();
  const url = process.env.DATABASE_URL;
  const demo = demoAuthEnabled();
  if (!url) {
    return {
      appointments: new MemoryAppointments(),
      services: new MemoryServices(),
      workers: new MemoryWorkers(),
      assignments: new MemoryAssignments(),
      identity: new MemoryIdentity({ demo, clock }),
      customers: new MemoryCustomers(),
      config: new MemoryBusinessConfig(barbershop.timeZone),
    };
  }
  database = connectDatabase(url);
  const close = () => {
    void closeApp();
  };
  process.once("SIGTERM", close);
  process.once("SIGINT", close);
  return {
    appointments: new PostgresAppointments(database),
    services: new PostgresServices(database),
    workers: new PostgresWorkers(database),
    assignments: new PostgresAssignments(database),
    identity: new PostgresIdentity(database, { demo, clock }),
    customers: new PostgresCustomers(database),
    config: new PostgresBusinessConfig(database),
  };
}

export function compose(options: ComposeOptions = {}) {
  const defaults =
    options.appointments &&
    options.services &&
    options.workers &&
    options.assignments &&
    options.identity &&
    options.customers &&
    options.config
      ? undefined
      : defaultAdapters();
  const services = options.services ?? defaults!.services;
  const workers = options.workers ?? defaults!.workers;
  const config = options.config ?? defaults!.config;
  const container = createContainer<Registry>();
  container.load(
    "appointments",
    appointmentsModule({
      repository: options.appointments ?? defaults!.appointments,
      catalog:
        options.catalog ?? new ComposedBookingCatalog(services, workers, config),
      services,
      workers,
      assignments: options.assignments ?? defaults!.assignments,
      identity: options.identity ?? defaults!.identity,
      customers: options.customers ?? defaults!.customers,
      config,
      clock: options.clock ?? clock,
    }),
  );
  return container;
}

export function setClock(next: Registry["clock"]) {
  currentClock = next;
}

function getApp() {
  app ??= compose();
  return app;
}

export async function closeApp() {
  const current = database;
  database = undefined;
  app = undefined;
  currentClock = Date.now;
  if (current) await current.close();
}

export const getInjection = <K extends keyof Registry>(key: K): Registry[K] =>
  getApp().get<never, K>(key);
