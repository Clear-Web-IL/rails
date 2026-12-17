import { createModule } from "@evyweb/ioctopus";
import { bookAppointment } from "../../src/application/use-cases/appointments/book-appointment.use-case";
import { MemoryAppointments } from "../../src/infrastructure/repositories/appointments.repository";
import { bookAppointmentController } from "../../src/interface-adapters/controllers/appointments/book-appointment.controller";
import type { Registry } from "../types";

export function appointmentsModule(
  repository: Registry["repository"] = new MemoryAppointments(),
) {
  const module = createModule<Registry>();
  module.bind("repository").toValue(repository);
  module.bind("book").toHigherOrderFunction(bookAppointment, ["repository"]);
  module
    .bind("controller")
    .toHigherOrderFunction(bookAppointmentController, ["book"]);
  return module;
}
