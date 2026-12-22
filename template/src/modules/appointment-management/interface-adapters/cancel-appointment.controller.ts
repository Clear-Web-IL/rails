import { z } from "zod";
import type { CancelAppointment } from "../application/use-cases/cancel-appointment.use-case";
import { InvalidBooking } from "../../../core/errors";
import type { Appointment } from "../entities/appointment";
import type { Principal } from "../../authentication/public";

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
    if (!parsed.success) throw new InvalidBooking();
    return present(await cancel(principal, parsed.data));
  };
