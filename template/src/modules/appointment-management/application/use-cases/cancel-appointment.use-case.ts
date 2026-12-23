import {
  ChangeRejected,
  Forbidden,
  UnknownAppointment,
} from "../../../../core/errors";
import { appointmentAccess } from "../../entities/access";
import { canChange } from "../../entities/lifecycle";
import type { Principal } from "../../../authentication/public";
import type { AppointmentsRepository } from "../repositories/appointments.repository.interface";
import {
  defaultSettings,
  type BusinessConfig,
} from "../../../../core/config";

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
    const access = appointmentAccess(principal, appointment);
    if (access === "hide") throw new UnknownAppointment();
    if (access === "deny") throw new Forbidden();
    const settings = config ? await config.settings() : defaultSettings;
    if (!settings.cancellationEnabled) throw new ChangeRejected();
    if (
      !allowed(
        appointment,
        clock(),
        settings.changeCutoffMinutes * 60_000,
      )
    ) {
      throw new ChangeRejected();
    }
    const cancelled = await repository.cancel(id);
    if (!cancelled) throw new ChangeRejected();
    return cancelled;
  };

export type CancelAppointment = ReturnType<typeof cancelAppointment>;
