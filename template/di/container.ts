import { createContainer } from "@evyweb/ioctopus";
import {
  connectDatabase,
  type Database,
} from "../src/infrastructure/db/connection";
import { MemoryAppointments } from "../src/infrastructure/repositories/appointments.repository";
import { PostgresAppointments } from "../src/infrastructure/repositories/postgres-appointments.repository";
import { appointmentsModule } from "./modules/appointments.module";
import type { Registry } from "./types";

let database: Database | undefined;
let app: ReturnType<typeof compose> | undefined;

function defaultRepository(): Registry["repository"] {
  const url = process.env.DATABASE_URL;
  if (!url) return new MemoryAppointments();
  database = connectDatabase(url);
  const close = () => {
    void closeApp();
  };
  process.once("SIGTERM", close);
  process.once("SIGINT", close);
  return new PostgresAppointments(database);
}

export function compose(repository?: Registry["repository"]) {
  const container = createContainer<Registry>();
  container.load(
    "appointments",
    appointmentsModule(repository ?? defaultRepository()),
  );
  return container;
}

function getApp() {
  app ??= compose();
  return app;
}

export async function closeApp() {
  const current = database;
  database = undefined;
  app = undefined;
  if (current) await current.close();
}

export const getInjection = <K extends keyof Registry>(key: K): Registry[K] =>
  getApp().get<never, K>(key);
