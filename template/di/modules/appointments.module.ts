import { createModule } from "@evyweb/ioctopus";
import { bookAppointment } from "../../src/application/use-cases/appointments/book-appointment.use-case";
import { cancelAppointment } from "../../src/application/use-cases/appointments/cancel-appointment.use-case";
import { listAvailability } from "../../src/application/use-cases/appointments/list-availability.use-case";
import { rescheduleAppointment } from "../../src/application/use-cases/appointments/reschedule-appointment.use-case";
import { MemoryAppointments } from "../../src/infrastructure/repositories/appointments.repository";
import { MemoryCatalog } from "../../src/infrastructure/repositories/catalog.repository";
import { bookAppointmentController } from "../../src/interface-adapters/controllers/appointments/book-appointment.controller";
import { cancelAppointmentController } from "../../src/interface-adapters/controllers/appointments/cancel-appointment.controller";
import { listAvailabilityController } from "../../src/interface-adapters/controllers/appointments/list-availability.controller";
import { rescheduleAppointmentController } from "../../src/interface-adapters/controllers/appointments/reschedule-appointment.controller";
import type { Registry } from "../types";

export function appointmentsModule(
  repository: Registry["repository"] = new MemoryAppointments(),
  catalog: Registry["catalog"] = new MemoryCatalog(),
  clock: Registry["clock"] = Date.now,
) {
  const module = createModule<Registry>();
  module.bind("repository").toValue(repository);
  module.bind("catalog").toValue(catalog);
  module.bind("clock").toValue(clock);
  module
    .bind("book")
    .toHigherOrderFunction(bookAppointment, ["repository", "catalog"]);
  module
    .bind("availability")
    .toHigherOrderFunction(listAvailability, ["repository", "catalog"]);
  module
    .bind("cancel")
    .toHigherOrderFunction(cancelAppointment, ["repository", "clock"]);
  module
    .bind("reschedule")
    .toHigherOrderFunction(rescheduleAppointment, [
      "repository",
      "catalog",
      "clock",
    ]);
  module
    .bind("controller")
    .toHigherOrderFunction(bookAppointmentController, ["book"]);
  module
    .bind("availabilityController")
    .toHigherOrderFunction(listAvailabilityController, ["availability"]);
  module
    .bind("cancelController")
    .toHigherOrderFunction(cancelAppointmentController, ["cancel"]);
  module
    .bind("rescheduleController")
    .toHigherOrderFunction(rescheduleAppointmentController, ["reschedule"]);
  return module;
}
