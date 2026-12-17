import { createContainer } from "@evyweb/ioctopus";
import { appointmentsModule } from "./modules/appointments.module";
import type { Registry } from "./types";

export function compose(repository?: Registry["repository"]) {
  const container = createContainer<Registry>();
  container.load("appointments", appointmentsModule(repository));
  return container;
}

const app = compose();
export const getInjection = <K extends keyof Registry>(key: K): Registry[K] =>
  app.get<never, K>(key);
