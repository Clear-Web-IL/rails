import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { IClockService } from "@/src/application/services/clock.service.interface";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";
import type { Service, UpdateService } from "@/src/entities/models/service";

export type IUpdateServiceUseCase = ReturnType<typeof updateServiceUseCase>;

export const updateServiceUseCase =
  (
    servicesRepository: IServicesRepository,
    appointmentsRepository: IAppointmentsRepository,
    clockService: IClockService,
  ) =>
  async (
    principal: Principal,
    id: string,
    update: UpdateService,
  ): Promise<Service> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }

    const current = await servicesRepository.getById(id);
    if (!current) {
      throw new NotFoundError("Service not found");
    }

    if (
      update.durationMinutes !== undefined &&
      update.durationMinutes !== current.durationMinutes
    ) {
      const appointments = await appointmentsRepository.list();
      const now = clockService.now();
      if (
        appointments.some(
          (appointment) =>
            appointment.serviceId === id &&
            appointment.status === "booked" &&
            appointment.end > now,
        )
      ) {
        throw new ConflictError(
          "Booked appointments still use this service duration",
        );
      }
    }

    const service = await servicesRepository.update(id, update);
    if (!service) {
      throw new NotFoundError("Service not found");
    }
    return service;
  };
