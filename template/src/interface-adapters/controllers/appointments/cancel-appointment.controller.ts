import { z } from "zod";
import type { CancelAppointment } from "../../../application/use-cases/appointments/cancel-appointment.use-case";
import { InvalidBooking } from "../../../entities/errors/appointment";
import type { Appointment } from "../../../entities/models/appointment";
import type { Principal } from "../../../entities/models/principal";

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
