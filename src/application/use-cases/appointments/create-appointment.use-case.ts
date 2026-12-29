import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import {
  AuthorizationError,
  BookingRuleError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import { isOpenSlot, openSlots } from "@/src/entities/models/availability";
import {
  appointmentInterval,
  type Appointment,
  type CreateAppointment,
} from "@/src/entities/models/appointment";
import {
  isGuest,
  type Principal,
} from "@/src/entities/models/principal";
import type { Settings } from "@/src/entities/models/settings";
import type { Worker } from "@/src/entities/models/worker";
import { calendarDateInTimeZone } from "@/src/entities/models/zoned-time";

export type ICreateAppointmentUseCase = ReturnType<
  typeof createAppointmentUseCase
>;

async function resolveWorker(
  workersRepository: IWorkersRepository,
  settings: Settings,
  workerId: string,
  serviceId: string,
): Promise<Worker> {
  if (settings.workerMode === "single") {
    const workers = await workersRepository.list();
    if (workers.length !== 1) {
      throw new BookingRuleError("Single worker mode needs one worker");
    }
    const only = workers[0];
    if (!only || workerId !== only.id) {
      throw new BookingRuleError("This business has one worker");
    }
    if (!only.serviceIds.includes(serviceId)) {
      throw new BookingRuleError("Worker does not offer this service");
    }
    return only;
  }

  const worker = await workersRepository.getById(workerId);
  if (!worker) {
    throw new NotFoundError("Worker not found");
  }
  if (!worker.serviceIds.includes(serviceId)) {
    throw new BookingRuleError("Worker does not offer this service");
  }
  return worker;
}

export const createAppointmentUseCase =
  (
    workersRepository: IWorkersRepository,
    servicesRepository: IServicesRepository,
    appointmentsRepository: IAppointmentsRepository,
    settingsRepository: ISettingsRepository,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    input: CreateAppointment,
  ): Promise<Appointment> => {
    const settings = await settingsRepository.get();
    if (!settings.bookingEnabled) {
      throw new BookingRuleError("Booking is disabled");
    }
    if (isGuest(principal) && !settings.guestBookingEnabled) {
      throw new AuthorizationError("Guest booking is disabled");
    }

    const service = await servicesRepository.getById(input.serviceId);
    if (!service) {
      throw new NotFoundError("Service not found");
    }
    const worker = await resolveWorker(
      workersRepository,
      settings,
      input.workerId,
      service.id,
    );

    if (input.start < clockService.now()) {
      throw new BookingRuleError("Cannot book a time in the past");
    }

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
      ...appointmentInterval(input.start, service.durationMinutes),
      workerId: worker.id,
      serviceId: service.id,
      ownerId: principal.id,
      status: "booked",
      createdAt: clockService.now(),
    });
    if (!created) {
      throw new ConflictError("That time is no longer available");
    }
    return created;
  };
