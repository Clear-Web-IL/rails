import { createModule } from "@evyweb/ioctopus";
import { bookAppointment } from "../modules/appointment-management/application/use-cases/book-appointment.use-case";
import { cancelAppointment } from "../modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import { getAppointment } from "../modules/appointment-management/application/use-cases/get-appointment.use-case";
import { listAppointments } from "../modules/appointment-management/application/use-cases/list-appointments.use-case";
import { listAvailability } from "../modules/appointment-management/application/use-cases/list-availability.use-case";
import { listSchedule } from "../modules/appointment-management/application/use-cases/list-schedule.use-case";
import { rescheduleAppointment } from "../modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import { listServices } from "../modules/service-management/application/use-cases/list-services.use-case";
import { listWorkers } from "../modules/worker-management/application/use-cases/list-workers.use-case";
import { replaceWorkerHours } from "../modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import { updateService } from "../modules/service-management/application/use-cases/update-service.use-case";
import { identifyCaller } from "../modules/authentication/application/use-cases/identify-caller.use-case";
import { getOwnProfile, getProfile } from "../modules/customer-management/application/use-cases/get-profile.use-case";
import { listProfiles } from "../modules/customer-management/application/use-cases/list-profiles.use-case";
import { updateProfile } from "../modules/customer-management/application/use-cases/update-profile.use-case";
import {
  getOwnProfileController,
  getProfileController,
} from "../modules/customer-management/interface-adapters/get-profile.controller";
import { listProfilesController } from "../modules/customer-management/interface-adapters/list-profiles.controller";
import { updateProfileController } from "../modules/customer-management/interface-adapters/update-profile.controller";
import { bookAppointmentController } from "../modules/appointment-management/interface-adapters/book-appointment.controller";
import { cancelAppointmentController } from "../modules/appointment-management/interface-adapters/cancel-appointment.controller";
import { getAppointmentController } from "../modules/appointment-management/interface-adapters/get-appointment.controller";
import { listAppointmentsController } from "../modules/appointment-management/interface-adapters/list-appointments.controller";
import { listAvailabilityController } from "../modules/appointment-management/interface-adapters/list-availability.controller";
import { listScheduleController } from "../modules/appointment-management/interface-adapters/list-schedule.controller";
import { rescheduleAppointmentController } from "../modules/appointment-management/interface-adapters/reschedule-appointment.controller";
import { listServicesController } from "../modules/service-management/interface-adapters/list-services.controller";
import { listWorkersController } from "../modules/worker-management/interface-adapters/list-workers.controller";
import { replaceWorkerHoursController } from "../modules/worker-management/interface-adapters/replace-worker-hours.controller";
import { updateServiceController } from "../modules/service-management/interface-adapters/update-service.controller";
import { identifyPrincipal } from "./identify";
import { updateSettings } from "./update-settings";
import type { Registry } from "./types";

export function appointmentsModule(
  adapters: Pick<
    Registry,
    | "repository"
    | "catalog"
    | "services"
    | "workers"
    | "assignments"
    | "identity"
    | "customers"
    | "config"
    | "clock"
  >,
) {
  const module = createModule<Registry>();
  module.bind("repository").toValue(adapters.repository);
  module.bind("catalog").toValue(adapters.catalog);
  module.bind("services").toValue(adapters.services);
  module.bind("workers").toValue(adapters.workers);
  module.bind("assignments").toValue(adapters.assignments);
  module.bind("identity").toValue(adapters.identity);
  module.bind("customers").toValue(adapters.customers);
  module.bind("config").toValue(adapters.config);
  module.bind("clock").toValue(adapters.clock);
  module
    .bind("book")
    .toHigherOrderFunction(
      (
        repository: Registry["repository"],
        catalog: Registry["catalog"],
        config: Registry["config"],
      ) => bookAppointment(repository, catalog, undefined, config),
      ["repository", "catalog", "config"],
    );
  module
    .bind("availability")
    .toHigherOrderFunction(
      (
        repository: Registry["repository"],
        catalog: Registry["catalog"],
        config: Registry["config"],
      ) => listAvailability(repository, catalog, undefined, config),
      ["repository", "catalog", "config"],
    );
  module
    .bind("cancel")
    .toHigherOrderFunction(
      (
        repository: Registry["repository"],
        clock: Registry["clock"],
        config: Registry["config"],
      ) => cancelAppointment(repository, clock, undefined, config),
      ["repository", "clock", "config"],
    );
  module
    .bind("reschedule")
    .toHigherOrderFunction(
      (
        repository: Registry["repository"],
        catalog: Registry["catalog"],
        clock: Registry["clock"],
        config: Registry["config"],
      ) =>
        rescheduleAppointment(
          repository,
          catalog,
          clock,
          undefined,
          undefined,
          config,
        ),
      ["repository", "catalog", "clock", "config"],
    );
  module
    .bind("getAppointment")
    .toHigherOrderFunction(getAppointment, ["repository"]);
  module
    .bind("listAppointments")
    .toHigherOrderFunction(listAppointments, ["repository"]);
  module
    .bind("listSchedule")
    .toHigherOrderFunction(listSchedule, ["repository", "catalog"]);
  module
    .bind("listServices")
    .toHigherOrderFunction(listServices, ["services", "config"]);
  module
    .bind("listWorkers")
    .toHigherOrderFunction(
      (workers: Registry["workers"], config: Registry["config"]) =>
        listWorkers(workers, config),
      ["workers", "config"],
    );
  module
    .bind("updateService")
    .toHigherOrderFunction(updateService, ["services"]);
  module
    .bind("replaceWorkerHours")
    .toHigherOrderFunction(replaceWorkerHours, ["workers"]);
  module
    .bind("identifyIdentity")
    .toHigherOrderFunction(identifyCaller, ["identity"]);
  module
    .bind("identify")
    .toHigherOrderFunction(identifyPrincipal, [
      "identifyIdentity",
      "assignments",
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
    .bind("getOwnProfile")
    .toHigherOrderFunction(getOwnProfile, ["customers"]);
  module.bind("getProfile").toHigherOrderFunction(getProfile, ["customers"]);
  module
    .bind("listProfiles")
    .toHigherOrderFunction(listProfiles, ["customers"]);
  module
    .bind("updateProfile")
    .toHigherOrderFunction(updateProfile, ["customers"]);
  module
    .bind("getOwnProfileController")
    .toHigherOrderFunction(getOwnProfileController, ["getOwnProfile"]);
  module
    .bind("getProfileController")
    .toHigherOrderFunction(getProfileController, ["getProfile"]);
  module
    .bind("listProfilesController")
    .toHigherOrderFunction(listProfilesController, ["listProfiles"]);
  module
    .bind("updateProfileController")
    .toHigherOrderFunction(updateProfileController, ["updateProfile"]);
  module
    .bind("identifyController")
    .toHigherOrderFunction(
      (identify: Registry["identify"]) => identify,
      ["identify"],
    );
  module
    .bind("updateSettings")
    .toHigherOrderFunction(updateSettings, ["config"]);
  module
    .bind("readSettings")
    .toHigherOrderFunction(
      (config: Registry["config"]) => () => config.settings(),
      ["config"],
    );
  return module;
}
