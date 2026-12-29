import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { ISettingsRepository } from "@/src/application/repositories/settings.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import { appointmentFitsHours } from "@/src/entities/models/availability";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";
import type { Hours, Worker } from "@/src/entities/models/worker";

export type IReplaceWorkerHoursUseCase = ReturnType<
  typeof replaceWorkerHoursUseCase
>;

export const replaceWorkerHoursUseCase =
  (
    workersRepository: IWorkersRepository,
    appointmentsRepository: IAppointmentsRepository,
    settingsRepository: ISettingsRepository,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    id: string,
    hours: Hours[],
  ): Promise<Worker> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }

    const current = await workersRepository.getById(id);
    if (!current) {
      throw new NotFoundError("Worker not found");
    }

    const settings = await settingsRepository.get();
    const appointments = await appointmentsRepository.listByWorkerId(id);
    const now = clockService.now();
    if (
      appointments.some(
        (appointment) =>
          appointment.status === "booked" &&
          appointment.end > now &&
          !appointmentFitsHours(appointment, hours, settings.timeZone),
      )
    ) {
      throw new ConflictError("Booked appointments fall outside the new hours");
    }

    const worker = await workersRepository.replaceHours(id, hours);
    if (!worker) {
      throw new NotFoundError("Worker not found");
    }
    return worker;
  };
