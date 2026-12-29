import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import { BookingRuleError, NotFoundError } from "@/src/entities/errors/common";
import { openSlots } from "@/src/entities/models/availability";
import type { Interval } from "@/src/entities/models/appointment";
import type { Settings } from "@/src/entities/models/settings";
import type { Worker } from "@/src/entities/models/worker";

export type AvailabilityQuery = {
  workerId?: string;
  serviceId: string;
  date: string;
};

export type IGetAvailabilityUseCase = ReturnType<typeof getAvailabilityUseCase>;

async function resolveWorker(
  workersRepository: IWorkersRepository,
  settings: Settings,
  workerId: string | undefined,
  serviceId: string,
): Promise<Worker> {
  if (settings.workerMode === "single") {
    const workers = await workersRepository.list();
    if (workers.length !== 1) {
      throw new BookingRuleError("Single worker mode needs one worker");
    }
    const only = workers[0];
    if (!only || (workerId && workerId !== only.id)) {
      throw new BookingRuleError("This business has one worker");
    }
    if (!only.serviceIds.includes(serviceId)) {
      throw new BookingRuleError("Worker does not offer this service");
    }
    return only;
  }

  if (!workerId) {
    throw new BookingRuleError("Worker is required");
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

export const getAvailabilityUseCase =
  (
    workersRepository: IWorkersRepository,
    servicesRepository: IServicesRepository,
    appointmentsRepository: IAppointmentsRepository,
    settingsRepository: ISettingsRepository,
    clockService: IClockService,
  ) =>
  async (query: AvailabilityQuery): Promise<Interval[]> => {
    const settings = await settingsRepository.get();
    if (!settings.bookingEnabled) {
      throw new BookingRuleError("Booking is disabled");
    }
    const service = await servicesRepository.getById(query.serviceId);
    if (!service) {
      throw new NotFoundError("Service not found");
    }
    const worker = await resolveWorker(
      workersRepository,
      settings,
      query.workerId,
      service.id,
    );
    const booked = (
      await appointmentsRepository.listByWorkerId(worker.id)
    ).filter((appointment) => appointment.status === "booked");
    return openSlots({
      date: query.date,
      timeZone: settings.timeZone,
      worker,
      durationMinutes: service.durationMinutes,
      now: clockService.now(),
      booked,
    });
  };
