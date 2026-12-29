import type { IAppointmentsRepository } from "@/src/application/repositories/appointments.repository.interface";
import { canBeWorker } from "@/src/entities/models/account";
import type { Appointment } from "@/src/entities/models/appointment";
import {
  canAdminister,
  type Principal,
} from "@/src/entities/models/principal";

export type IListAppointmentsUseCase = ReturnType<
  typeof listAppointmentsUseCase
>;

export const listAppointmentsUseCase =
  (appointmentsRepository: IAppointmentsRepository) =>
  async (principal: Principal): Promise<Appointment[]> => {
    if (canAdminister(principal)) {
      return appointmentsRepository.list();
    }

    const owned = await appointmentsRepository.listByOwnerId(principal.id);
    const workerIds = canBeWorker(principal) ? principal.workerIds : [];
    const staff = (
      await Promise.all(
        workerIds.map((workerId) =>
          appointmentsRepository.listByWorkerId(workerId),
        ),
      )
    ).flat();

    const byId = new Map<string, Appointment>();
    for (const appointment of [...owned, ...staff]) {
      byId.set(appointment.id, appointment);
    }
    return [...byId.values()].sort(
      (a, b) => a.start - b.start || a.id.localeCompare(b.id),
    );
  };
