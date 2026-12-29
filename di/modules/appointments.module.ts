import { createModule } from "@evyweb/ioctopus";

import { cancelAppointmentUseCase } from "@/src/application/use-cases/appointments/cancel-appointment.use-case";
import { createAppointmentUseCase } from "@/src/application/use-cases/appointments/create-appointment.use-case";
import { getAppointmentUseCase } from "@/src/application/use-cases/appointments/get-appointment.use-case";
import { getAvailabilityUseCase } from "@/src/application/use-cases/appointments/get-availability.use-case";
import { listAppointmentsUseCase } from "@/src/application/use-cases/appointments/list-appointments.use-case";
import { rescheduleAppointmentUseCase } from "@/src/application/use-cases/appointments/reschedule-appointment.use-case";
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
    .toHigherOrderFunction(createAppointmentUseCase, [
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IServicesRepository,
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IClockService,
    ]);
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
    .toHigherOrderFunction(cancelAppointmentUseCase, [
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IClockService,
    ]);
  appointmentsModule
    .bind(DI_SYMBOLS.IRescheduleAppointmentUseCase)
    .toHigherOrderFunction(rescheduleAppointmentUseCase, [
      DI_SYMBOLS.IAppointmentsRepository,
      DI_SYMBOLS.IWorkersRepository,
      DI_SYMBOLS.IServicesRepository,
      DI_SYMBOLS.ISettingsRepository,
      DI_SYMBOLS.IClockService,
    ]);

  return appointmentsModule;
}
