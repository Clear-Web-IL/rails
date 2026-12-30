import { createModule } from "@evyweb/ioctopus";
import { bookAppointment } from "@/src/modules/appointment-management/application/use-cases/book-appointment.use-case";
import { cancelAppointment } from "@/src/modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import { getAppointment } from "@/src/modules/appointment-management/application/use-cases/get-appointment.use-case";
import { listAppointments } from "@/src/modules/appointment-management/application/use-cases/list-appointments.use-case";
import { listAvailability } from "@/src/modules/appointment-management/application/use-cases/list-availability.use-case";
import { listSchedule } from "@/src/modules/appointment-management/application/use-cases/list-schedule.use-case";
import { rescheduleAppointment } from "@/src/modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import { listServices } from "@/src/modules/service-management/application/use-cases/list-services.use-case";
import { listWorkers } from "@/src/modules/worker-management/application/use-cases/list-workers.use-case";
import { replaceWorkerHours } from "@/src/modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import { updateWorker } from "@/src/modules/worker-management/application/use-cases/update-worker.use-case";
import { updateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import { createService } from "@/src/modules/service-management/application/use-cases/create-service.use-case";
import { deleteService } from "@/src/modules/service-management/application/use-cases/delete-service.use-case";
import { createWorker } from "@/src/modules/worker-management/application/use-cases/create-worker.use-case";
import { deleteWorker } from "@/src/modules/worker-management/application/use-cases/delete-worker.use-case";
import { appointmentCatalogUsage } from "@/src/composition/catalog-usage";
import { appointmentCustomerUsage } from "@/src/composition/customer-usage";
import { removeCustomer } from "@/src/composition/remove-customer";
import { identifyCaller } from "@/src/modules/authentication/application/use-cases/identify-caller.use-case";
import { registerAccount } from "@/src/modules/authentication/application/use-cases/register-account.use-case";
import { signInWithPassword } from "@/src/modules/authentication/application/use-cases/sign-in.use-case";
import { signOut } from "@/src/modules/authentication/application/use-cases/sign-out.use-case";
import { recoverAccount } from "@/src/modules/authentication/application/use-cases/recover-account.use-case";
import { resetPassword } from "@/src/modules/authentication/application/use-cases/reset-password.use-case";
import { createAccount } from "@/src/modules/authentication/application/use-cases/create-account.use-case";
import {
  createAccountController,
  recoverAccountController,
  registerAccountController,
  resetPasswordController,
  signInController,
  signOutController,
} from "@/src/modules/authentication/interface-adapters/account.controller";
import { requestOtp } from "@/src/modules/authentication/application/use-cases/request-otp.use-case";
import { verifyOtp } from "@/src/modules/authentication/application/use-cases/verify-otp.use-case";
import { addIdentifier } from "@/src/modules/authentication/application/use-cases/add-identifier.use-case";
import {
  addIdentifierController,
  requestOtpController,
  verifyOtpController,
} from "@/src/modules/authentication/interface-adapters/otp.controller";
import { transferGuestAppointments } from "@/src/composition/transfer-guest-appointments";
import { createOtpDelivery } from "@/src/modules/authentication/infrastructure/otp-delivery";
import { Forbidden } from "@/src/core/errors";
import { registerCustomer } from "@/src/composition/register-customer";
import { createStaffAccount } from "@/src/composition/create-staff-account";
import { getOwnProfile, getProfile } from "@/src/modules/customer-management/application/use-cases/get-profile.use-case";
import { listProfiles } from "@/src/modules/customer-management/application/use-cases/list-profiles.use-case";
import { updateProfile } from "@/src/modules/customer-management/application/use-cases/update-profile.use-case";
import { deleteCustomer } from "@/src/modules/customer-management/application/use-cases/delete-customer.use-case";
import {
  getOwnProfileController,
  getProfileController,
} from "@/src/modules/customer-management/interface-adapters/get-profile.controller";
import { listProfilesController } from "@/src/modules/customer-management/interface-adapters/list-profiles.controller";
import { updateProfileController } from "@/src/modules/customer-management/interface-adapters/update-profile.controller";
import { deleteCustomerController } from "@/src/modules/customer-management/interface-adapters/delete-customer.controller";
import { bookAppointmentController } from "@/src/modules/appointment-management/interface-adapters/book-appointment.controller";
import { cancelAppointmentController } from "@/src/modules/appointment-management/interface-adapters/cancel-appointment.controller";
import { getAppointmentController } from "@/src/modules/appointment-management/interface-adapters/get-appointment.controller";
import { listAppointmentsController } from "@/src/modules/appointment-management/interface-adapters/list-appointments.controller";
import { listAvailabilityController } from "@/src/modules/appointment-management/interface-adapters/list-availability.controller";
import { listScheduleController } from "@/src/modules/appointment-management/interface-adapters/list-schedule.controller";
import { rescheduleAppointmentController } from "@/src/modules/appointment-management/interface-adapters/reschedule-appointment.controller";
import { listServicesController } from "@/src/modules/service-management/interface-adapters/list-services.controller";
import { listWorkersController } from "@/src/modules/worker-management/interface-adapters/list-workers.controller";
import { replaceWorkerHoursController } from "@/src/modules/worker-management/interface-adapters/replace-worker-hours.controller";
import { updateWorkerController } from "@/src/modules/worker-management/interface-adapters/update-worker.controller";
import { updateServiceController } from "@/src/modules/service-management/interface-adapters/update-service.controller";
import { createServiceController } from "@/src/modules/service-management/interface-adapters/create-service.controller";
import { deleteServiceController } from "@/src/modules/service-management/interface-adapters/delete-service.controller";
import { createWorkerController } from "@/src/modules/worker-management/interface-adapters/create-worker.controller";
import { deleteWorkerController } from "@/src/modules/worker-management/interface-adapters/delete-worker.controller";
import { identifyPrincipal } from "@/src/composition/identify";
import { updateSettings } from "@/src/composition/update-settings";
import type { Registry } from "@/src/composition/types";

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
        clock: Registry["clock"],
      ) => bookAppointment(repository, catalog, undefined, config, clock),
      ["repository", "catalog", "config", "clock"],
    );
  module
    .bind("availability")
    .toHigherOrderFunction(
      (
        repository: Registry["repository"],
        catalog: Registry["catalog"],
        config: Registry["config"],
        clock: Registry["clock"],
      ) => listAvailability(repository, catalog, undefined, config, clock),
      ["repository", "catalog", "config", "clock"],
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
    .toHigherOrderFunction(getAppointment, ["repository", "clock"]);
  module
    .bind("listAppointments")
    .toHigherOrderFunction(listAppointments, ["repository", "clock"]);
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
    .bind("catalogUsage")
    .toHigherOrderFunction(appointmentCatalogUsage, ["repository"]);
  module
    .bind("createService")
    .toHigherOrderFunction(createService, ["services"]);
  module
    .bind("updateService")
    .toHigherOrderFunction(updateService, ["services"]);
  module
    .bind("deleteService")
    .toHigherOrderFunction(deleteService, ["services", "catalogUsage"]);
  module
    .bind("createWorker")
    .toHigherOrderFunction(createWorker, ["workers"]);
  module
    .bind("replaceWorkerHours")
    .toHigherOrderFunction(replaceWorkerHours, ["workers"]);
  module
    .bind("updateWorker")
    .toHigherOrderFunction(updateWorker, ["workers"]);
  module
    .bind("deleteWorker")
    .toHigherOrderFunction(deleteWorker, [
      "workers",
      "assignments",
      "catalogUsage",
    ]);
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
    .bind("createServiceController")
    .toHigherOrderFunction(createServiceController, ["createService"]);
  module
    .bind("updateServiceController")
    .toHigherOrderFunction(updateServiceController, ["updateService"]);
  module
    .bind("deleteServiceController")
    .toHigherOrderFunction(deleteServiceController, ["deleteService"]);
  module
    .bind("createWorkerController")
    .toHigherOrderFunction(createWorkerController, ["createWorker"]);
  module
    .bind("replaceWorkerHoursController")
    .toHigherOrderFunction(replaceWorkerHoursController, ["replaceWorkerHours"]);
  module
    .bind("updateWorkerController")
    .toHigherOrderFunction(updateWorkerController, ["updateWorker"]);
  module
    .bind("deleteWorkerController")
    .toHigherOrderFunction(deleteWorkerController, ["deleteWorker"]);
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
    .bind("customerUsage")
    .toHigherOrderFunction(appointmentCustomerUsage, ["repository"]);
  module
    .bind("deleteCustomer")
    .toHigherOrderFunction(deleteCustomer, ["customers", "customerUsage"]);
  module
    .bind("removeCustomer")
    .toHigherOrderFunction(removeCustomer, ["deleteCustomer", "identity"]);
  module
    .bind("deleteCustomerController")
    .toHigherOrderFunction(deleteCustomerController, ["removeCustomer"]);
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
  module
    .bind("registerAccount")
    .toHigherOrderFunction(registerAccount, ["identity", "clock"]);
  module
    .bind("registerCustomer")
    .toHigherOrderFunction(registerCustomer, ["registerAccount", "customers"]);
  module
    .bind("signInWithPassword")
    .toHigherOrderFunction(signInWithPassword, ["identity", "clock"]);
  module.bind("signOut").toHigherOrderFunction(signOut, ["identity"]);
  module
    .bind("recoverAccount")
    .toHigherOrderFunction(recoverAccount, ["identity", "clock"]);
  module
    .bind("resetPassword")
    .toHigherOrderFunction(resetPassword, ["identity", "clock"]);
  module
    .bind("createStaffAccount")
    .toHigherOrderFunction(
      (identity: Registry["identity"], assignments: Registry["assignments"]) =>
        createStaffAccount(createAccount(identity), assignments),
      ["identity", "assignments"],
    );
  module
    .bind("registerAccountController")
    .toHigherOrderFunction(registerAccountController, ["registerCustomer"]);
  module
    .bind("signInController")
    .toHigherOrderFunction(signInController, ["signInWithPassword"]);
  module
    .bind("signOutController")
    .toHigherOrderFunction(signOutController, ["signOut"]);
  module
    .bind("recoverAccountController")
    .toHigherOrderFunction(recoverAccountController, ["recoverAccount"]);
  module
    .bind("resetPasswordController")
    .toHigherOrderFunction(resetPasswordController, ["resetPassword"]);
  module
    .bind("createAccountController")
    .toHigherOrderFunction(createAccountController, ["createStaffAccount"]);
  module
    .bind("requestOtpController")
    .toHigherOrderFunction(
      (
        identity: Registry["identity"],
        clock: Registry["clock"],
        config: Registry["config"],
      ) =>
        requestOtpController(
          requestOtp(identity, clock, createOtpDelivery(), async () => {
            const settings = await config.settings();
            return settings.guestRetentionDays;
          }),
        ),
      ["identity", "clock", "config"],
    );
  module
    .bind("verifyOtpController")
    .toHigherOrderFunction(
      (
        identity: Registry["identity"],
        clock: Registry["clock"],
        config: Registry["config"],
      ) =>
        verifyOtpController(async (input) => {
          if (input.purpose === "guest") {
            const settings = await config.settings();
            if (!settings.guestBookingEnabled) throw new Forbidden();
          }
          return verifyOtp(identity, clock)(input);
        }),
      ["identity", "clock", "config"],
    );
  module
    .bind("addIdentifierController")
    .toHigherOrderFunction(
      (identity: Registry["identity"], clock: Registry["clock"]) =>
        addIdentifierController(addIdentifier(identity, clock)),
      ["identity", "clock"],
    );
  module
    .bind("transferGuestAppointments")
    .toHigherOrderFunction(transferGuestAppointments, [
      "identity",
      "repository",
      "clock",
    ]);
  return module;
}
