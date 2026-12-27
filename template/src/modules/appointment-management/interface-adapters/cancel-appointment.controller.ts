import { z } from "zod";
import type { CancelAppointment } from "@/src/modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";
import type { Principal } from "@/src/modules/authentication/public";

const idInput = z.uuid();

function present({
  id,
  start,
  end,
  workerId,
  serviceId,
  ownerId,
  status,
}: Appointment) {
  return {
    id,
    workerId,
    serviceId,
    ownerId,
    status,
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
  };
}

export const cancelAppointmentController =
  (cancel: CancelAppointment) => async (principal: Principal, id: unknown) => {
    const parsed = idInput.safeParse(id);
    if (!parsed.success) throw new InvalidBooking("invalid_cancellation");
    return present(await cancel(principal, parsed.data));
  };
