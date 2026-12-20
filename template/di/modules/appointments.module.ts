import { createModule } from "@evyweb/ioctopus";
import { bookAppointment } from "../../src/application/use-cases/appointments/book-appointment.use-case";
import { listAvailability } from "../../src/application/use-cases/appointments/list-availability.use-case";
import { MemoryAppointments } from "../../src/infrastructure/repositories/appointments.repository";
import { MemoryCatalog } from "../../src/infrastructure/repositories/catalog.repository";
import { bookAppointmentController } from "../../src/interface-adapters/controllers/appointments/book-appointment.controller";
import { listAvailabilityController } from "../../src/interface-adapters/controllers/appointments/list-availability.controller";
import type { Registry } from "../types";

export function appointmentsModule(
  repository: Registry["repository"] = new MemoryAppointments(),
  catalog: Registry["catalog"] = new MemoryCatalog(),
) {
  const module = createModule<Registry>();
  module.bind("repository").toValue(repository);
  module.bind("catalog").toValue(catalog);
  module
    .bind("book")
    .toHigherOrderFunction(bookAppointment, ["repository", "catalog"]);
  module
    .bind("availability")
    .toHigherOrderFunction(listAvailability, ["repository", "catalog"]);
  module
    .bind("controller")
    .toHigherOrderFunction(bookAppointmentController, ["book"]);
  module
    .bind("availabilityController")
    .toHigherOrderFunction(listAvailabilityController, ["availability"]);
  return module;
}
