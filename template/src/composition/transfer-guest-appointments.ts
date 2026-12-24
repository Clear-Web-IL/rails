import { Forbidden, Unauthenticated } from "@/src/core/errors";
import type { AppointmentsRepository } from "@/src/modules/appointment-management/public";
import { isUpcomingGuestAppointment } from "@/src/modules/appointment-management/entities/access";
import type { IdentityRepository } from "@/src/modules/authentication/public";
import { isGuest, type Principal } from "@/src/modules/authentication/public";

export const transferGuestAppointments =
  (
    identities: IdentityRepository,
    appointments: AppointmentsRepository,
    clock: () => number,
  ) =>
  async (principal: Principal, verificationToken: string) => {
    if (principal.role !== "customer" || isGuest(principal)) {
      throw new Forbidden();
    }
    const verified = await identities.consumeVerification(
      verificationToken,
      "transfer",
      clock(),
    );
    if (!verified) throw new Unauthenticated();
    const guest = await identities.findByIdentifier(verified.kind, verified.value);
    if (!guest?.guest) return { transferred: [] as string[] };
    const owned = await appointments.listOwned(guest.identityId);
    const transferred: string[] = [];
    for (const appointment of owned) {
      if (!isUpcomingGuestAppointment(appointment, clock())) continue;
      const moved = await appointments.transferOwner(
        appointment.id,
        principal.id,
      );
      if (moved) transferred.push(moved.id);
    }
    return { transferred };
  };

export type TransferGuestAppointments = ReturnType<
  typeof transferGuestAppointments
>;
