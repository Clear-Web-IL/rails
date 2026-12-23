import type { Principal } from "@/src/modules/authentication/public";
import type { AppointmentsRepository } from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";

export const listAppointments =
  (repository: AppointmentsRepository) => async (principal: Principal) => {
    if (principal.role === "customer") {
      return repository.listOwned(principal.id);
    }
    if (principal.role === "worker") {
      return repository.listAssigned(principal.workerIds);
    }
    return repository.listAll();
  };

export type ListAppointments = ReturnType<typeof listAppointments>;
