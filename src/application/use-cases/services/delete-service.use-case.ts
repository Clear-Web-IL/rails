import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import type { IServicesRepository } from "@/src/application/repositories/services.repository.interface";
import type { IWorkersRepository } from "@/src/application/repositories/workers.repository.interface";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";

export type IDeleteServiceUseCase = ReturnType<typeof deleteServiceUseCase>;

export const deleteServiceUseCase =
  (
    servicesRepository: IServicesRepository,
    workersRepository: IWorkersRepository,
    appointmentsRepository: IAppointmentsRepository,
  ) =>
  async (principal: Principal, id: string): Promise<void> => {
    if (!canAdminister(principal)) {
      throw new AuthorizationError("Administrator role required");
    }
    const service = await servicesRepository.getById(id);
    if (!service) {
      throw new NotFoundError("Service not found");
    }

    const workers = await workersRepository.list();
    if (workers.some((worker) => worker.serviceIds.includes(id))) {
      throw new ConflictError("Service is still offered by a worker");
    }
    const appointments = await appointmentsRepository.list();
    if (appointments.some((appointment) => appointment.serviceId === id)) {
      throw new ConflictError("Service is still used by an appointment");
    }

    const deleted = await servicesRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError("Service not found");
    }
  };
