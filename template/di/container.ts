import { createContainer } from "@evyweb/ioctopus";
import {
  connectDatabase,
  type Database,
} from "../src/infrastructure/db/connection";
import { MemoryAppointments } from "../src/infrastructure/repositories/appointments.repository";
import { MemoryCatalog } from "../src/infrastructure/repositories/catalog.repository";
import { MemoryIdentity } from "../src/infrastructure/repositories/identity.repository";
import { PostgresAppointments } from "../src/infrastructure/repositories/postgres-appointments.repository";
import { PostgresCatalog } from "../src/infrastructure/repositories/postgres-catalog.repository";
import { PostgresIdentity } from "../src/infrastructure/repositories/postgres-identity.repository";
import { appointmentsModule } from "./modules/appointments.module";
import type { Registry } from "./types";

let database: Database | undefined;
let app: ReturnType<typeof compose> | undefined;
let currentClock: Registry["clock"] = Date.now;
const clock: Registry["clock"] = () => currentClock();

export type ComposeOptions = {
  appointments?: Registry["repository"];
  catalog?: Registry["catalog"];
  identity?: Registry["identity"];
  clock?: Registry["clock"];
};

function defaultAdapters(): ComposeOptions {
  const url = process.env.DATABASE_URL;
  if (!url) {
    return {
      appointments: new MemoryAppointments(),
      catalog: new MemoryCatalog(),
      identity: new MemoryIdentity(),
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
    catalog: new PostgresCatalog(database),
    identity: new PostgresIdentity(database),
  };
}

export function compose(options: ComposeOptions = {}) {
  const defaults =
    options.appointments && options.catalog && options.identity
      ? undefined
      : defaultAdapters();
  const container = createContainer<Registry>();
  container.load(
    "appointments",
    appointmentsModule(
      options.appointments ?? defaults?.appointments,
      options.catalog ?? defaults?.catalog,
      options.identity ?? defaults?.identity,
      options.clock ?? clock,
    ),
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
