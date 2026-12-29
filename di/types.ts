import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IOtpChallengesRepository } from "@/src/application/repositories/otp-challenges.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { ISessionsRepository } from "@/src/application/repositories/sessions.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IGetHealthUseCase } from "@/src/application/use-cases/health/get-health.use-case";
import type { IGetServicesUseCase } from "@/src/application/use-cases/services/get-services.use-case";
import type { IGetWorkersUseCase } from "@/src/application/use-cases/workers/get-workers.use-case";
import type { IGetHealthController } from "@/src/interface-adapters/controllers/health/get-health.controller";
import type { IGetServicesController } from "@/src/interface-adapters/controllers/services/get-services.controller";
import type { IGetWorkersController } from "@/src/interface-adapters/controllers/workers/get-workers.controller";

export const DI_SYMBOLS = {
  IClockService: Symbol.for("IClockService"),
  IGetHealthUseCase: Symbol.for("IGetHealthUseCase"),
  IGetHealthController: Symbol.for("IGetHealthController"),
  IServicesRepository: Symbol.for("IServicesRepository"),
  IGetServicesUseCase: Symbol.for("IGetServicesUseCase"),
  IGetServicesController: Symbol.for("IGetServicesController"),
  IWorkersRepository: Symbol.for("IWorkersRepository"),
  IGetWorkersUseCase: Symbol.for("IGetWorkersUseCase"),
  IGetWorkersController: Symbol.for("IGetWorkersController"),
  IAccountsRepository: Symbol.for("IAccountsRepository"),
  IAppointmentsRepository: Symbol.for("IAppointmentsRepository"),
  ISessionsRepository: Symbol.for("ISessionsRepository"),
  ISettingsRepository: Symbol.for("ISettingsRepository"),
  IOtpChallengesRepository: Symbol.for("IOtpChallengesRepository"),
} as const;

export interface DI_RETURN_TYPES {
  IClockService: IClockService;
  IGetHealthUseCase: IGetHealthUseCase;
  IGetHealthController: IGetHealthController;
  IServicesRepository: IServicesRepository;
  IGetServicesUseCase: IGetServicesUseCase;
  IGetServicesController: IGetServicesController;
  IWorkersRepository: IWorkersRepository;
  IGetWorkersUseCase: IGetWorkersUseCase;
  IGetWorkersController: IGetWorkersController;
  IAccountsRepository: IAccountsRepository;
  IAppointmentsRepository: IAppointmentsRepository;
  ISessionsRepository: ISessionsRepository;
  ISettingsRepository: ISettingsRepository;
  IOtpChallengesRepository: IOtpChallengesRepository;
}
