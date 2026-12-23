import { createModule } from "@evyweb/ioctopus";
import { bookAppointment } from "../application/use-cases/book-appointment.use-case";
import { cancelAppointment } from "../application/use-cases/cancel-appointment.use-case";
import { getAppointment } from "../application/use-cases/get-appointment.use-case";
import { listAppointments } from "../application/use-cases/list-appointments.use-case";
import { listAvailability } from "../application/use-cases/list-availability.use-case";
import { listSchedule } from "../application/use-cases/list-schedule.use-case";
import { rescheduleAppointment } from "../application/use-cases/reschedule-appointment.use-case";
import { bookAppointmentController } from "../interface-adapters/book-appointment.controller";
import { cancelAppointmentController } from "../interface-adapters/cancel-appointment.controller";
import { getAppointmentController } from "../interface-adapters/get-appointment.controller";
import { listAppointmentsController } from "../interface-adapters/list-appointments.controller";
import { listAvailabilityController } from "../interface-adapters/list-availability.controller";
import { listScheduleController } from "../interface-adapters/list-schedule.controller";
import { rescheduleAppointmentController } from "../interface-adapters/reschedule-appointment.controller";
import type { AppointmentsRepository } from "../application/repositories/appointments.repository.interface";
import type { BookingCatalog } from "../application/repositories/booking-catalog.interface";
import type { BusinessConfig } from "../../../core/config";

export type AppointmentRegistry = {
  repository: AppointmentsRepository;
  catalog: BookingCatalog;
  clock: () => number;
  config: BusinessConfig;
  book: ReturnType<typeof bookAppointment>;
  availability: ReturnType<typeof listAvailability>;
  cancel: ReturnType<typeof cancelAppointment>;
  reschedule: ReturnType<typeof rescheduleAppointment>;
  getAppointment: ReturnType<typeof getAppointment>;
  listAppointments: ReturnType<typeof listAppointments>;
  listSchedule: ReturnType<typeof listSchedule>;
  controller: ReturnType<typeof bookAppointmentController>;
  availabilityController: ReturnType<typeof listAvailabilityController>;
  cancelController: ReturnType<typeof cancelAppointmentController>;
  rescheduleController: ReturnType<typeof rescheduleAppointmentController>;
  getAppointmentController: ReturnType<typeof getAppointmentController>;
  listAppointmentsController: ReturnType<typeof listAppointmentsController>;
  listScheduleController: ReturnType<typeof listScheduleController>;
};

export function appointmentManagementModule(
  repository: AppointmentsRepository,
  catalog: BookingCatalog,
  clock: () => number,
  config: BusinessConfig,
) {
  const module = createModule<AppointmentRegistry>();
  module.bind("repository").toValue(repository);
  module.bind("catalog").toValue(catalog);
  module.bind("clock").toValue(clock);
  module.bind("config").toValue(config);
  module
    .bind("book")
    .toHigherOrderFunction(
      (
        repository: AppointmentsRepository,
        catalog: BookingCatalog,
        config: BusinessConfig,
      ) => bookAppointment(repository, catalog, undefined, config),
      ["repository", "catalog", "config"],
    );
  module
    .bind("availability")
    .toHigherOrderFunction(
      (
        repository: AppointmentsRepository,
        catalog: BookingCatalog,
        config: BusinessConfig,
      ) => listAvailability(repository, catalog, undefined, config),
      ["repository", "catalog", "config"],
    );
  module
    .bind("cancel")
    .toHigherOrderFunction(
      (
        repository: AppointmentsRepository,
        clock: () => number,
        config: BusinessConfig,
      ) => cancelAppointment(repository, clock, undefined, config),
      ["repository", "clock", "config"],
    );
  module
    .bind("reschedule")
    .toHigherOrderFunction(
      (
        repository: AppointmentsRepository,
        catalog: BookingCatalog,
        clock: () => number,
        config: BusinessConfig,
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
  return module;
}
