import type { BusinessConfig } from "../core/config";
import type { IdentityRepository } from "../modules/authentication/public";
import type { IdentifyCaller } from "../modules/authentication/public";
import type { AppointmentsRepository } from "../modules/appointment-management/public";
import type { BookingCatalog } from "../modules/appointment-management/public";
import type { ServiceRepository } from "../modules/service-management/public";
import type {
  AssignmentRepository,
  WorkerRepository,
} from "../modules/worker-management/public";
import type { BookAppointment } from "../modules/appointment-management/application/use-cases/book-appointment.use-case";
import type {
  CancelAppointment,
  Clock,
} from "../modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import type { GetAppointment } from "../modules/appointment-management/application/use-cases/get-appointment.use-case";
import type { ListAppointments } from "../modules/appointment-management/application/use-cases/list-appointments.use-case";
import type { ListAvailability } from "../modules/appointment-management/application/use-cases/list-availability.use-case";
import type { ListSchedule } from "../modules/appointment-management/application/use-cases/list-schedule.use-case";
import type { RescheduleAppointment } from "../modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import type { ListServices } from "../modules/service-management/application/use-cases/list-services.use-case";
import type { ListWorkers } from "../modules/worker-management/application/use-cases/list-workers.use-case";
import type { ReplaceWorkerHours } from "../modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import type { UpdateService } from "../modules/service-management/application/use-cases/update-service.use-case";
import type { bookAppointmentController } from "../modules/appointment-management/interface-adapters/book-appointment.controller";
import type { cancelAppointmentController } from "../modules/appointment-management/interface-adapters/cancel-appointment.controller";
import type { getAppointmentController } from "../modules/appointment-management/interface-adapters/get-appointment.controller";
import type { listAppointmentsController } from "../modules/appointment-management/interface-adapters/list-appointments.controller";
import type { listAvailabilityController } from "../modules/appointment-management/interface-adapters/list-availability.controller";
import type { listScheduleController } from "../modules/appointment-management/interface-adapters/list-schedule.controller";
import type { rescheduleAppointmentController } from "../modules/appointment-management/interface-adapters/reschedule-appointment.controller";
import type { listServicesController } from "../modules/service-management/interface-adapters/list-services.controller";
import type { listWorkersController } from "../modules/worker-management/interface-adapters/list-workers.controller";
import type { replaceWorkerHoursController } from "../modules/worker-management/interface-adapters/replace-worker-hours.controller";
import type { updateServiceController } from "../modules/service-management/interface-adapters/update-service.controller";
import type { IdentifyPrincipal } from "./identify";
import type { UpdateSettings } from "./update-settings";
import type { CapabilitySettings } from "../core/config";

export type Registry = {
  repository: AppointmentsRepository;
  catalog: BookingCatalog;
  services: ServiceRepository;
  workers: WorkerRepository;
  assignments: AssignmentRepository;
  identity: IdentityRepository;
  config: BusinessConfig;
  clock: Clock;
  book: BookAppointment;
  availability: ListAvailability;
  cancel: CancelAppointment;
  reschedule: RescheduleAppointment;
  getAppointment: GetAppointment;
  listAppointments: ListAppointments;
  listSchedule: ListSchedule;
  listServices: ListServices;
  listWorkers: ListWorkers;
  updateService: UpdateService;
  replaceWorkerHours: ReplaceWorkerHours;
  identifyIdentity: IdentifyCaller;
  identify: IdentifyPrincipal;
  controller: ReturnType<typeof bookAppointmentController>;
  availabilityController: ReturnType<typeof listAvailabilityController>;
  cancelController: ReturnType<typeof cancelAppointmentController>;
  rescheduleController: ReturnType<typeof rescheduleAppointmentController>;
  getAppointmentController: ReturnType<typeof getAppointmentController>;
  listAppointmentsController: ReturnType<typeof listAppointmentsController>;
  listScheduleController: ReturnType<typeof listScheduleController>;
  listServicesController: ReturnType<typeof listServicesController>;
  listWorkersController: ReturnType<typeof listWorkersController>;
  updateServiceController: ReturnType<typeof updateServiceController>;
  replaceWorkerHoursController: ReturnType<typeof replaceWorkerHoursController>;
  identifyController: IdentifyPrincipal;
  updateSettings: UpdateSettings;
  readSettings: () => Promise<CapabilitySettings>;
};
