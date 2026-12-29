import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import { BookingRuleError, NotFoundError } from "@/src/entities/errors/common";
import { openSlots, resolveBookingWorker } from "@/src/entities/models/availability";
import type { Interval } from "@/src/entities/models/appointment";

export type AvailabilityQuery = {
  workerId?: string;
  serviceId: string;
  date: string;
};

export type IGetAvailabilityUseCase = ReturnType<typeof getAvailabilityUseCase>;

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
    const worker = resolveBookingWorker(
      await workersRepository.list(),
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
