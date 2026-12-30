import { createModule } from "@evyweb/ioctopus";

import { cancelAppointmentUseCase } from "@/src/application/use-cases/appointments/cancel-appointment.use-case";
import { createAppointmentUseCase } from "@/src/application/use-cases/appointments/create-appointment.use-case";
import { getAppointmentUseCase } from "@/src/application/use-cases/appointments/get-appointment.use-case";
import { getAvailabilityUseCase } from "@/src/application/use-cases/appointments/get-availability.use-case";
import { listAppointmentsUseCase } from "@/src/application/use-cases/appointments/list-appointments.use-case";
import { rescheduleAppointmentUseCase } from "@/src/application/use-cases/appointments/reschedule-appointment.use-case";
import {
  createAppointmentController,
  getAppointmentController,
} from "@/src/interface-adapters/controllers/appointments/appointments.controller";
import { getAvailabilityController } from "@/src/interface-adapters/controllers/appointments/get-availability.controller";
import { transactional } from "@/di/transactional";
import { DI_SYMBOLS } from "@/di/types";

export function createAppointmentsModule() {
  const appointmentsModule = createModule();

  appointmentsModule
    .bind(DI_SYMBOLS.IGetAvailabilityUseCase)
    .toHigherOrderFunction(getAvailabilityUseCase, [
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IServicesRepository,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IClockService,
    ]);
  appointmentsModule
    .bind(DI_SYMBOLS.ICreateAppointmentUseCase)
    .toHigherOrderFunction(
      transactional(createAppointmentUseCase, { retryOnVersionConflict: true }),
      [
        DI_SYMBOLS.IUnitOfWork,
        DI_SYMBOLS.IWorkersRepository,
        DI_SYMBOLS.IServicesRepository,
        DI_SYMBOLS.IAppointmentsRepository,
        DI_SYMBOLS.ISettingsRepository,
        DI_SYMBOLS.IAccountsRepository,
        DI_SYMBOLS.IClockService,
      ],
    );
  appointmentsModule
    .bind(DI_SYMBOLS.IGetAppointmentUseCase)
    .toHigherOrderFunction(getAppointmentUseCase, [
      DI_SYMBOLS.IAppointmentsRepository,
    ]);
  appointmentsModule
    .bind(DI_SYMBOLS.IListAppointmentsUseCase)
    .toHigherOrderFunction(listAppointmentsUseCase, [
      DI_SYMBOLS.IAppointmentsRepository,
    ]);
  appointmentsModule
    .bind(DI_SYMBOLS.ICancelAppointmentUseCase)
    .toHigherOrderFunction(transactional(cancelAppointmentUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IClockService,
    ]);
  appointmentsModule
    .bind(DI_SYMBOLS.IRescheduleAppointmentUseCase)
    .toHigherOrderFunction(transactional(rescheduleAppointmentUseCase), [
      DI_SYMBOLS.IUnitOfWork,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IServicesRepository,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IClockService,
    ]);

  appointmentsModule
    .bind(DI_SYMBOLS.IGetAvailabilityController)
    .toHigherOrderFunction(getAvailabilityController, [
      DI_SYMBOLS.IGetAvailabilityUseCase,
    ]);
  appointmentsModule
    .bind(DI_SYMBOLS.ICreateAppointmentController)
    .toHigherOrderFunction(createAppointmentController, [
      DI_SYMBOLS.ICreateAppointmentUseCase,
    ]);
  appointmentsModule
    .bind(DI_SYMBOLS.IGetAppointmentController)
    .toHigherOrderFunction(getAppointmentController, [
      DI_SYMBOLS.IGetAppointmentUseCase,
    ]);

  return appointmentsModule;
}
