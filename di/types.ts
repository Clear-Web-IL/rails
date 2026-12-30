import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IOtpConsumer } from "@/src/application/services/otp-consumer.service.interface";
import type { IOtpDeliveryService } from "@/src/application/services/otp-delivery.service.interface";
import type { IOtpService } from "@/src/application/services/otp.service.interface";
import type { IPasswordHasher } from "@/src/application/services/password-hasher.service.interface";
import type { IUnitOfWork } from "@/src/application/services/unit-of-work.service.interface";
import type { ICancelAppointmentUseCase } from "@/src/application/use-cases/appointments/cancel-appointment.use-case";
import type { ICreateAppointmentUseCase } from "@/src/application/use-cases/appointments/create-appointment.use-case";
import type { IGetAppointmentUseCase } from "@/src/application/use-cases/appointments/get-appointment.use-case";
import type { IGetAvailabilityUseCase } from "@/src/application/use-cases/appointments/get-availability.use-case";
import type { IListAppointmentsUseCase } from "@/src/application/use-cases/appointments/list-appointments.use-case";
import type { IRescheduleAppointmentUseCase } from "@/src/application/use-cases/appointments/reschedule-appointment.use-case";
import type { IAddIdentifierUseCase } from "@/src/application/use-cases/auth/add-identifier.use-case";
import type { IChangePasswordUseCase } from "@/src/application/use-cases/auth/change-password.use-case";
import type { ICleanupExpiredGuestsUseCase } from "@/src/application/use-cases/auth/cleanup-expired-guests.use-case";
import type { IConvertGuestUseCase } from "@/src/application/use-cases/auth/convert-guest.use-case";
import type { ICreateGuestUseCase } from "@/src/application/use-cases/auth/create-guest.use-case";
import type { IGetAccountUseCase } from "@/src/application/use-cases/auth/get-account.use-case";
import type { IGetPrincipalUseCase } from "@/src/application/use-cases/auth/get-principal.use-case";
import type { IListAccountsUseCase } from "@/src/application/use-cases/auth/list-accounts.use-case";
import type { IRegisterUseCase } from "@/src/application/use-cases/auth/register.use-case";
import type { IRequestOtpUseCase } from "@/src/application/use-cases/auth/request-otp.use-case";
import type { ISignInUseCase } from "@/src/application/use-cases/auth/sign-in.use-case";
import type { ISignInWithOtpUseCase } from "@/src/application/use-cases/auth/sign-in-with-otp.use-case";
import type { ISignOutUseCase } from "@/src/application/use-cases/auth/sign-out.use-case";
import type { ITransferGuestUseCase } from "@/src/application/use-cases/auth/transfer-guest.use-case";
import type { IUpdateAccountUseCase } from "@/src/application/use-cases/auth/update-account.use-case";
import type { IGetHealthUseCase } from "@/src/application/use-cases/health/get-health.use-case";
import type { ICreateServiceUseCase } from "@/src/application/use-cases/services/create-service.use-case";
import type { IDeleteServiceUseCase } from "@/src/application/use-cases/services/delete-service.use-case";
import type { IGetServiceUseCase } from "@/src/application/use-cases/services/get-service.use-case";
import type { IGetServicesUseCase } from "@/src/application/use-cases/services/get-services.use-case";
import type { IUpdateServiceUseCase } from "@/src/application/use-cases/services/update-service.use-case";
import type { IGetSettingsUseCase } from "@/src/application/use-cases/settings/get-settings.use-case";
import type { IUpdateSettingsUseCase } from "@/src/application/use-cases/settings/update-settings.use-case";
import type { ICreateWorkerUseCase } from "@/src/application/use-cases/workers/create-worker.use-case";
import type { IDeleteWorkerUseCase } from "@/src/application/use-cases/workers/delete-worker.use-case";
import type { IGetWorkerUseCase } from "@/src/application/use-cases/workers/get-worker.use-case";
import type { IGetWorkersUseCase } from "@/src/application/use-cases/workers/get-workers.use-case";
import type { IReplaceWorkerHoursUseCase } from "@/src/application/use-cases/workers/replace-worker-hours.use-case";
import type { IUpdateWorkerUseCase } from "@/src/application/use-cases/workers/update-worker.use-case";
import type {
  ICreateAppointmentController,
  IGetAppointmentController,
} from "@/src/interface-adapters/controllers/appointments/appointments.controller";
import type { IGetAvailabilityController } from "@/src/interface-adapters/controllers/appointments/get-availability.controller";
import type {
  IGetPrincipalController,
  ISignInController,
  ISignOutController,
} from "@/src/interface-adapters/controllers/auth/session.controller";
import type { IGetHealthController } from "@/src/interface-adapters/controllers/health/get-health.controller";
import type { IGetServicesController } from "@/src/interface-adapters/controllers/services/get-services.controller";
import type { IGetWorkersController } from "@/src/interface-adapters/controllers/workers/get-workers.controller";

export const DI_SYMBOLS = {
  IUnitOfWork: Symbol.for("IUnitOfWork"),
  IClockService: Symbol.for("IClockService"),
  IPasswordHasher: Symbol.for("IPasswordHasher"),
  IOtpService: Symbol.for("IOtpService"),
  IOtpDeliveryService: Symbol.for("IOtpDeliveryService"),
  IOtpConsumer: Symbol.for("IOtpConsumer"),
  IGetHealthUseCase: Symbol.for("IGetHealthUseCase"),
  IGetHealthController: Symbol.for("IGetHealthController"),
  IServicesRepository: Symbol.for("IServicesRepository"),
  IGetServicesUseCase: Symbol.for("IGetServicesUseCase"),
  IGetServiceUseCase: Symbol.for("IGetServiceUseCase"),
  ICreateServiceUseCase: Symbol.for("ICreateServiceUseCase"),
  IUpdateServiceUseCase: Symbol.for("IUpdateServiceUseCase"),
  IDeleteServiceUseCase: Symbol.for("IDeleteServiceUseCase"),
  IGetServicesController: Symbol.for("IGetServicesController"),
  IWorkersRepository: Symbol.for("IWorkersRepository"),
  IGetWorkersUseCase: Symbol.for("IGetWorkersUseCase"),
  IGetWorkerUseCase: Symbol.for("IGetWorkerUseCase"),
  ICreateWorkerUseCase: Symbol.for("ICreateWorkerUseCase"),
  IUpdateWorkerUseCase: Symbol.for("IUpdateWorkerUseCase"),
  IDeleteWorkerUseCase: Symbol.for("IDeleteWorkerUseCase"),
  IReplaceWorkerHoursUseCase: Symbol.for("IReplaceWorkerHoursUseCase"),
  IGetWorkersController: Symbol.for("IGetWorkersController"),
  IAccountsRepository: Symbol.for("IAccountsRepository"),
  IAppointmentsRepository: Symbol.for("IAppointmentsRepository"),
  ISessionsRepository: Symbol.for("ISessionsRepository"),
  ISettingsRepository: Symbol.for("ISettingsRepository"),
  IOtpChallengesRepository: Symbol.for("IOtpChallengesRepository"),
  IGetSettingsUseCase: Symbol.for("IGetSettingsUseCase"),
  IUpdateSettingsUseCase: Symbol.for("IUpdateSettingsUseCase"),
  IGetAvailabilityUseCase: Symbol.for("IGetAvailabilityUseCase"),
  IGetAvailabilityController: Symbol.for("IGetAvailabilityController"),
  ICreateAppointmentUseCase: Symbol.for("ICreateAppointmentUseCase"),
  ICreateAppointmentController: Symbol.for("ICreateAppointmentController"),
  IGetAppointmentUseCase: Symbol.for("IGetAppointmentUseCase"),
  IGetAppointmentController: Symbol.for("IGetAppointmentController"),
  IListAppointmentsUseCase: Symbol.for("IListAppointmentsUseCase"),
  ICancelAppointmentUseCase: Symbol.for("ICancelAppointmentUseCase"),
  IRescheduleAppointmentUseCase: Symbol.for("IRescheduleAppointmentUseCase"),
  IRegisterUseCase: Symbol.for("IRegisterUseCase"),
  ICreateGuestUseCase: Symbol.for("ICreateGuestUseCase"),
  ISignInUseCase: Symbol.for("ISignInUseCase"),
  ISignInWithOtpUseCase: Symbol.for("ISignInWithOtpUseCase"),
  ISignOutUseCase: Symbol.for("ISignOutUseCase"),
  IRequestOtpUseCase: Symbol.for("IRequestOtpUseCase"),
  IGetPrincipalUseCase: Symbol.for("IGetPrincipalUseCase"),
  ISignInController: Symbol.for("ISignInController"),
  ISignOutController: Symbol.for("ISignOutController"),
  IGetPrincipalController: Symbol.for("IGetPrincipalController"),
  IGetAccountUseCase: Symbol.for("IGetAccountUseCase"),
  IListAccountsUseCase: Symbol.for("IListAccountsUseCase"),
  IUpdateAccountUseCase: Symbol.for("IUpdateAccountUseCase"),
  IChangePasswordUseCase: Symbol.for("IChangePasswordUseCase"),
  IConvertGuestUseCase: Symbol.for("IConvertGuestUseCase"),
  IAddIdentifierUseCase: Symbol.for("IAddIdentifierUseCase"),
  ITransferGuestUseCase: Symbol.for("ITransferGuestUseCase"),
  ICleanupExpiredGuestsUseCase: Symbol.for("ICleanupExpiredGuestsUseCase"),
} as const;

export interface DI_RETURN_TYPES {
  IUnitOfWork: IUnitOfWork;
  IClockService: IClockService;
  IPasswordHasher: IPasswordHasher;
  IOtpService: IOtpService;
  IOtpDeliveryService: IOtpDeliveryService;
  IOtpConsumer: IOtpConsumer;
  IGetHealthUseCase: IGetHealthUseCase;
  IGetHealthController: IGetHealthController;
  IServicesRepository: IServicesRepository;
  IGetServicesUseCase: IGetServicesUseCase;
  IGetServiceUseCase: IGetServiceUseCase;
  ICreateServiceUseCase: ICreateServiceUseCase;
  IUpdateServiceUseCase: IUpdateServiceUseCase;
  IDeleteServiceUseCase: IDeleteServiceUseCase;
  IGetServicesController: IGetServicesController;
  IWorkersRepository: IWorkersRepository;
  IGetWorkersUseCase: IGetWorkersUseCase;
  IGetWorkerUseCase: IGetWorkerUseCase;
  ICreateWorkerUseCase: ICreateWorkerUseCase;
  IUpdateWorkerUseCase: IUpdateWorkerUseCase;
  IDeleteWorkerUseCase: IDeleteWorkerUseCase;
  IReplaceWorkerHoursUseCase: IReplaceWorkerHoursUseCase;
  IGetWorkersController: IGetWorkersController;
  IAccountsRepository: IAccountsRepository;
  IAppointmentsRepository: IAppointmentsRepository;
  ISessionsRepository: ISessionsRepository;
  ISettingsRepository: ISettingsRepository;
  IOtpChallengesRepository: IOtpChallengesRepository;
  IGetSettingsUseCase: IGetSettingsUseCase;
  IUpdateSettingsUseCase: IUpdateSettingsUseCase;
  IGetAvailabilityUseCase: IGetAvailabilityUseCase;
  IGetAvailabilityController: IGetAvailabilityController;
  ICreateAppointmentUseCase: ICreateAppointmentUseCase;
  ICreateAppointmentController: ICreateAppointmentController;
  IGetAppointmentUseCase: IGetAppointmentUseCase;
  IGetAppointmentController: IGetAppointmentController;
  IListAppointmentsUseCase: IListAppointmentsUseCase;
  ICancelAppointmentUseCase: ICancelAppointmentUseCase;
  IRescheduleAppointmentUseCase: IRescheduleAppointmentUseCase;
  IRegisterUseCase: IRegisterUseCase;
  ICreateGuestUseCase: ICreateGuestUseCase;
  ISignInUseCase: ISignInUseCase;
  ISignInWithOtpUseCase: ISignInWithOtpUseCase;
  ISignOutUseCase: ISignOutUseCase;
  IRequestOtpUseCase: IRequestOtpUseCase;
  IGetPrincipalUseCase: IGetPrincipalUseCase;
  ISignInController: ISignInController;
  ISignOutController: ISignOutController;
  IGetPrincipalController: IGetPrincipalController;
  IGetAccountUseCase: IGetAccountUseCase;
  IListAccountsUseCase: IListAccountsUseCase;
  IUpdateAccountUseCase: IUpdateAccountUseCase;
  IChangePasswordUseCase: IChangePasswordUseCase;
  IConvertGuestUseCase: IConvertGuestUseCase;
  IAddIdentifierUseCase: IAddIdentifierUseCase;
  ITransferGuestUseCase: ITransferGuestUseCase;
  ICleanupExpiredGuestsUseCase: ICleanupExpiredGuestsUseCase;
}
