import type { BusinessConfig } from "@/src/core/config";
import type { IdentityRepository } from "@/src/modules/authentication/public";
import type { IdentifyCaller } from "@/src/modules/authentication/public";
import type { AppointmentsRepository } from "@/src/modules/appointment-management/public";
import type { BookingCatalog } from "@/src/modules/appointment-management/public";
import type { ServiceRepository } from "@/src/modules/service-management/public";
import type {
  AssignmentRepository,
  WorkerRepository,
} from "@/src/modules/worker-management/public";
import type { BookAppointment } from "@/src/modules/appointment-management/application/use-cases/book-appointment.use-case";
import type {
  CancelAppointment,
  Clock,
} from "@/src/modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import type { GetAppointment } from "@/src/modules/appointment-management/application/use-cases/get-appointment.use-case";
import type { ListAppointments } from "@/src/modules/appointment-management/application/use-cases/list-appointments.use-case";
import type { ListAvailability } from "@/src/modules/appointment-management/application/use-cases/list-availability.use-case";
import type { ListSchedule } from "@/src/modules/appointment-management/application/use-cases/list-schedule.use-case";
import type { RescheduleAppointment } from "@/src/modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import type { ListServices } from "@/src/modules/service-management/application/use-cases/list-services.use-case";
import type { ListWorkers } from "@/src/modules/worker-management/application/use-cases/list-workers.use-case";
import type { ReplaceWorkerHours } from "@/src/modules/worker-management/application/use-cases/replace-worker-hours.use-case";
import type { UpdateWorker } from "@/src/modules/worker-management/application/use-cases/update-worker.use-case";
import type { UpdateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import type { CreateService } from "@/src/modules/service-management/application/use-cases/create-service.use-case";
import type { DeleteService } from "@/src/modules/service-management/application/use-cases/delete-service.use-case";
import type { CreateWorker } from "@/src/modules/worker-management/application/use-cases/create-worker.use-case";
import type { DeleteWorker } from "@/src/modules/worker-management/application/use-cases/delete-worker.use-case";
import type { ServiceUsage } from "@/src/modules/service-management/public";
import type { WorkerUsage } from "@/src/modules/worker-management/public";
import type { bookAppointmentController } from "@/src/modules/appointment-management/interface-adapters/book-appointment.controller";
import type { cancelAppointmentController } from "@/src/modules/appointment-management/interface-adapters/cancel-appointment.controller";
import type { getAppointmentController } from "@/src/modules/appointment-management/interface-adapters/get-appointment.controller";
import type { listAppointmentsController } from "@/src/modules/appointment-management/interface-adapters/list-appointments.controller";
import type { listAvailabilityController } from "@/src/modules/appointment-management/interface-adapters/list-availability.controller";
import type { listScheduleController } from "@/src/modules/appointment-management/interface-adapters/list-schedule.controller";
import type { rescheduleAppointmentController } from "@/src/modules/appointment-management/interface-adapters/reschedule-appointment.controller";
import type { listServicesController } from "@/src/modules/service-management/interface-adapters/list-services.controller";
import type { listWorkersController } from "@/src/modules/worker-management/interface-adapters/list-workers.controller";
import type { replaceWorkerHoursController } from "@/src/modules/worker-management/interface-adapters/replace-worker-hours.controller";
import type { updateWorkerController } from "@/src/modules/worker-management/interface-adapters/update-worker.controller";
import type { updateServiceController } from "@/src/modules/service-management/interface-adapters/update-service.controller";
import type { createServiceController } from "@/src/modules/service-management/interface-adapters/create-service.controller";
import type { deleteServiceController } from "@/src/modules/service-management/interface-adapters/delete-service.controller";
import type { createWorkerController } from "@/src/modules/worker-management/interface-adapters/create-worker.controller";
import type { deleteWorkerController } from "@/src/modules/worker-management/interface-adapters/delete-worker.controller";
import type { CustomerRepository } from "@/src/modules/customer-management/public";
import type { GetOwnProfile, GetProfile } from "@/src/modules/customer-management/application/use-cases/get-profile.use-case";
import type { ListProfiles } from "@/src/modules/customer-management/application/use-cases/list-profiles.use-case";
import type { UpdateProfile } from "@/src/modules/customer-management/application/use-cases/update-profile.use-case";
import type { DeleteCustomer } from "@/src/modules/customer-management/application/use-cases/delete-customer.use-case";
import type { CustomerUsage } from "@/src/modules/customer-management/public";
import type { getOwnProfileController, getProfileController } from "@/src/modules/customer-management/interface-adapters/get-profile.controller";
import type { listProfilesController } from "@/src/modules/customer-management/interface-adapters/list-profiles.controller";
import type { updateProfileController } from "@/src/modules/customer-management/interface-adapters/update-profile.controller";
import type { deleteCustomerController } from "@/src/modules/customer-management/interface-adapters/delete-customer.controller";
import type { RemoveCustomer } from "@/src/composition/remove-customer";
import type { IdentifyPrincipal } from "@/src/composition/identify";
import type { UpdateSettings } from "@/src/composition/update-settings";
import type { RegisterCustomer } from "@/src/composition/register-customer";
import type { CreateStaffAccount } from "@/src/composition/create-staff-account";
import type { CapabilitySettings } from "@/src/core/config";
import type { SignInWithPassword } from "@/src/modules/authentication/public";
import type { SignOut } from "@/src/modules/authentication/application/use-cases/sign-out.use-case";
import type { RecoverAccount } from "@/src/modules/authentication/application/use-cases/recover-account.use-case";
import type { ResetPassword } from "@/src/modules/authentication/application/use-cases/reset-password.use-case";
import type { RegisterAccount } from "@/src/modules/authentication/public";
import type {
  createAccountController,
  recoverAccountController,
  registerAccountController,
  resetPasswordController,
  signInController,
  signOutController,
} from "@/src/modules/authentication/interface-adapters/account.controller";
import type {
  addIdentifierController,
  requestOtpController,
  verifyOtpController,
} from "@/src/modules/authentication/interface-adapters/otp.controller";
import type { TransferGuestAppointments } from "@/src/composition/transfer-guest-appointments";

export type Registry = {
  repository: AppointmentsRepository;
  catalog: BookingCatalog;
  services: ServiceRepository;
  workers: WorkerRepository;
  assignments: AssignmentRepository;
  identity: IdentityRepository;
  customers: CustomerRepository;
  getOwnProfile: GetOwnProfile;
  getProfile: GetProfile;
  listProfiles: ListProfiles;
  updateProfile: UpdateProfile;
  getOwnProfileController: ReturnType<typeof getOwnProfileController>;
  getProfileController: ReturnType<typeof getProfileController>;
  listProfilesController: ReturnType<typeof listProfilesController>;
  updateProfileController: ReturnType<typeof updateProfileController>;
  customerUsage: CustomerUsage;
  deleteCustomer: DeleteCustomer;
  removeCustomer: RemoveCustomer;
  deleteCustomerController: ReturnType<typeof deleteCustomerController>;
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
  catalogUsage: ServiceUsage & WorkerUsage;
  createService: CreateService;
  updateService: UpdateService;
  deleteService: DeleteService;
  createWorker: CreateWorker;
  replaceWorkerHours: ReplaceWorkerHours;
  updateWorker: UpdateWorker;
  deleteWorker: DeleteWorker;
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
  createServiceController: ReturnType<typeof createServiceController>;
  updateServiceController: ReturnType<typeof updateServiceController>;
  deleteServiceController: ReturnType<typeof deleteServiceController>;
  createWorkerController: ReturnType<typeof createWorkerController>;
  replaceWorkerHoursController: ReturnType<typeof replaceWorkerHoursController>;
  updateWorkerController: ReturnType<typeof updateWorkerController>;
  deleteWorkerController: ReturnType<typeof deleteWorkerController>;
  identifyController: IdentifyPrincipal;
  updateSettings: UpdateSettings;
  readSettings: () => Promise<CapabilitySettings>;
  registerAccount: RegisterAccount;
  registerCustomer: RegisterCustomer;
  signInWithPassword: SignInWithPassword;
  signOut: SignOut;
  recoverAccount: RecoverAccount;
  resetPassword: ResetPassword;
  createStaffAccount: CreateStaffAccount;
  registerAccountController: ReturnType<typeof registerAccountController>;
  signInController: ReturnType<typeof signInController>;
  signOutController: ReturnType<typeof signOutController>;
  recoverAccountController: ReturnType<typeof recoverAccountController>;
  resetPasswordController: ReturnType<typeof resetPasswordController>;
  createAccountController: ReturnType<typeof createAccountController>;
  requestOtpController: ReturnType<typeof requestOtpController>;
  verifyOtpController: ReturnType<typeof verifyOtpController>;
  addIdentifierController: ReturnType<typeof addIdentifierController>;
  transferGuestAppointments: TransferGuestAppointments;
};
