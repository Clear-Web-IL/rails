import {
  ChangeRejected,
  Forbidden,
  UnknownAppointment,
} from "@/src/core/errors";
import { appointmentAccess } from "@/src/modules/appointment-management/entities/access";
import { canChange } from "@/src/modules/appointment-management/entities/lifecycle";
import type { Principal } from "@/src/modules/authentication/public";
import type { AppointmentsRepository } from "@/src/modules/appointment-management/application/repositories/appointments.repository.interface";
import {
  defaultSettings,
  type BusinessConfig,
} from "@/src/core/config";

export type Clock = () => number;

export const cancelAppointment =
  (
    repository: AppointmentsRepository,
    clock: Clock,
    allowed: typeof canChange = canChange,
    config?: BusinessConfig,
  ) =>
  async (principal: Principal, id: string) => {
    const appointment = await repository.get(id);
    if (!appointment) throw new UnknownAppointment();
    const access = appointmentAccess(principal, appointment, clock());
    if (access === "hide") throw new UnknownAppointment();
    if (access === "deny") throw new Forbidden();
    const settings = config ? await config.settings() : defaultSettings;
    if (!settings.cancellationEnabled) throw new ChangeRejected("cancel_rejected");
    if (
      !allowed(
        appointment,
        clock(),
        settings.changeCutoffMinutes * 60_000,
      )
    ) {
      throw new ChangeRejected("cancel_rejected");
    }
    const cancelled = await repository.cancel(id);
    if (!cancelled) throw new ChangeRejected("cancel_rejected");
    return cancelled;
  };

export type CancelAppointment = ReturnType<typeof cancelAppointment>;
