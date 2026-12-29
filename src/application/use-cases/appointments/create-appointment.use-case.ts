import type { IAccountsRepository } from "@/src/application/repositories/accounts.repository.interface";
import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import {
  AuthorizationError,
  BookingRuleError,
  ConflictError,
  InputParseError,
  NotFoundError,
} from "@/src/entities/errors/common";
import {
  isOpenSlot,
  openSlots,
  resolveBookingWorker,
} from "@/src/entities/models/availability";
import {
  appointmentInterval,
  appointmentTimestampSchema,
  type Appointment,
  type CreateAppointment,
} from "@/src/entities/models/appointment";
import type { Principal } from "@/src/entities/models/principal";
import { calendarDateInTimeZone } from "@/src/entities/models/zoned-time";

export type ICreateAppointmentUseCase = ReturnType<
  typeof createAppointmentUseCase
>;

export const createAppointmentUseCase =
  (
    workersRepository: IWorkersRepository,
    servicesRepository: IServicesRepository,
    appointmentsRepository: IAppointmentsRepository,
    settingsRepository: ISettingsRepository,
    accountsRepository: IAccountsRepository,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    input: CreateAppointment,
  ): Promise<Appointment> => {
    if (!appointmentTimestampSchema.safeParse(input.start).success) {
      throw new InputParseError("Invalid appointment start timestamp");
    }

    const settings = await settingsRepository.get();
    if (!settings.bookingEnabled) {
      throw new BookingRuleError("Booking is disabled");
    }
    const owner = await accountsRepository.getById(principal.id);
    if (!owner) {
      throw new NotFoundError("Account not found");
    }
    if (owner.guest && !settings.guestBookingEnabled) {
      throw new AuthorizationError("Guest booking is disabled");
    }

    const service = await servicesRepository.getById(input.serviceId);
    if (!service) {
      throw new NotFoundError("Service not found");
    }
    const worker = resolveBookingWorker(
      await workersRepository.list(),
      settings,
      input.workerId,
      service.id,
    );

    if (input.start < clockService.now()) {
      throw new BookingRuleError("Cannot book a time in the past");
    }
    const interval = appointmentInterval(input.start, service.durationMinutes);

    const booked = (
      await appointmentsRepository.listByWorkerId(worker.id)
    ).filter((appointment) => appointment.status === "booked");
    const slots = openSlots({
      date: calendarDateInTimeZone(input.start, settings.timeZone),
      timeZone: settings.timeZone,
      worker,
      durationMinutes: service.durationMinutes,
      now: clockService.now(),
      booked,
    });
    if (!isOpenSlot(slots, input.start)) {
      throw new ConflictError("That time is no longer available");
    }

    const created = await appointmentsRepository.createIfAvailable({
      ...interval,
      workerId: worker.id,
      serviceId: service.id,
      ownerId: owner.id,
      status: "booked",
      createdAt: clockService.now(),
    });
    if (!created) {
      throw new ConflictError("That time is no longer available");
    }
    return created;
  };
