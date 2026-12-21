import { createModule } from "@evyweb/ioctopus";
import { bookAppointment } from "../../src/application/use-cases/appointments/book-appointment.use-case";
import { cancelAppointment } from "../../src/application/use-cases/appointments/cancel-appointment.use-case";
import { getAppointment } from "../../src/application/use-cases/appointments/get-appointment.use-case";
import { listAppointments } from "../../src/application/use-cases/appointments/list-appointments.use-case";
import { listAvailability } from "../../src/application/use-cases/appointments/list-availability.use-case";
import { listSchedule } from "../../src/application/use-cases/appointments/list-schedule.use-case";
import { rescheduleAppointment } from "../../src/application/use-cases/appointments/reschedule-appointment.use-case";
import { listServices } from "../../src/application/use-cases/catalog/list-services.use-case";
import { listWorkers } from "../../src/application/use-cases/catalog/list-workers.use-case";
import { replaceWorkerHours } from "../../src/application/use-cases/catalog/replace-worker-hours.use-case";
import { updateService } from "../../src/application/use-cases/catalog/update-service.use-case";
import { identifyCaller } from "../../src/application/use-cases/identity/identify-caller.use-case";
import { MemoryAppointments } from "../../src/infrastructure/repositories/appointments.repository";
import { MemoryCatalog } from "../../src/infrastructure/repositories/catalog.repository";
import { MemoryIdentity } from "../../src/infrastructure/repositories/identity.repository";
import { bookAppointmentController } from "../../src/interface-adapters/controllers/appointments/book-appointment.controller";
import { cancelAppointmentController } from "../../src/interface-adapters/controllers/appointments/cancel-appointment.controller";
import { getAppointmentController } from "../../src/interface-adapters/controllers/appointments/get-appointment.controller";
import { listAppointmentsController } from "../../src/interface-adapters/controllers/appointments/list-appointments.controller";
import { listAvailabilityController } from "../../src/interface-adapters/controllers/appointments/list-availability.controller";
import { listScheduleController } from "../../src/interface-adapters/controllers/appointments/list-schedule.controller";
import { rescheduleAppointmentController } from "../../src/interface-adapters/controllers/appointments/reschedule-appointment.controller";
import { listServicesController } from "../../src/interface-adapters/controllers/catalog/list-services.controller";
import { listWorkersController } from "../../src/interface-adapters/controllers/catalog/list-workers.controller";
import { replaceWorkerHoursController } from "../../src/interface-adapters/controllers/catalog/replace-worker-hours.controller";
import { updateServiceController } from "../../src/interface-adapters/controllers/catalog/update-service.controller";
import { identifyCallerController } from "../../src/interface-adapters/controllers/identity/identify-caller.controller";
import type { Registry } from "../types";

export function appointmentsModule(
  repository: Registry["repository"] = new MemoryAppointments(),
  catalog: Registry["catalog"] = new MemoryCatalog(),
  identity: Registry["identity"] = new MemoryIdentity(),
  clock: Registry["clock"] = Date.now,
) {
  const module = createModule<Registry>();
  module.bind("repository").toValue(repository);
  module.bind("catalog").toValue(catalog);
  module.bind("identity").toValue(identity);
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
    .bind("getAppointment")
    .toHigherOrderFunction(getAppointment, ["repository"]);
  module
    .bind("listAppointments")
    .toHigherOrderFunction(listAppointments, ["repository"]);
  module
    .bind("listSchedule")
    .toHigherOrderFunction(listSchedule, ["repository", "catalog"]);
  module.bind("listServices").toHigherOrderFunction(listServices, ["catalog"]);
  module.bind("listWorkers").toHigherOrderFunction(listWorkers, ["catalog"]);
  module
    .bind("updateService")
    .toHigherOrderFunction(updateService, ["catalog"]);
  module
    .bind("replaceWorkerHours")
    .toHigherOrderFunction(replaceWorkerHours, ["catalog"]);
  module.bind("identify").toHigherOrderFunction(identifyCaller, ["identity"]);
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
  module
    .bind("getAppointmentController")
    .toHigherOrderFunction(getAppointmentController, ["getAppointment"]);
  module
    .bind("listAppointmentsController")
    .toHigherOrderFunction(listAppointmentsController, ["listAppointments"]);
  module
    .bind("listScheduleController")
    .toHigherOrderFunction(listScheduleController, ["listSchedule"]);
  module
    .bind("listServicesController")
    .toHigherOrderFunction(listServicesController, ["listServices"]);
  module
    .bind("listWorkersController")
    .toHigherOrderFunction(listWorkersController, ["listWorkers"]);
  module
    .bind("updateServiceController")
    .toHigherOrderFunction(updateServiceController, ["updateService"]);
  module
    .bind("replaceWorkerHoursController")
    .toHigherOrderFunction(replaceWorkerHoursController, ["replaceWorkerHours"]);
  module
    .bind("identifyController")
    .toHigherOrderFunction(identifyCallerController, ["identify"]);
  return module;
}
