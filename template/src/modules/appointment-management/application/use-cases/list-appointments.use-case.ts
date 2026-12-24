import type { Principal } from "@/src/modules/authentication/public";
import { isGuest } from "@/src/modules/authentication/public";
import { isUpcomingGuestAppointment } from "@/src/modules/appointment-management/entities/access";
import type { AppointmentsRepository } from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";

export const listAppointments =
  (repository: AppointmentsRepository, clock: () => number = () => 0) =>
  async (principal: Principal) => {
    if (principal.role === "customer") {
      const owned = await repository.listOwned(principal.id);
      if (!isGuest(principal)) return owned;
      return owned.filter((appointment) =>
        isUpcomingGuestAppointment(appointment, clock()),
      );
    }
    if (principal.role === "worker") {
      return repository.listAssigned(principal.workerIds);
    }
    return repository.listAll();
  };

export type ListAppointments = ReturnType<typeof listAppointments>;
