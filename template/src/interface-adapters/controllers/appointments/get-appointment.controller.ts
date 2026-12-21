import { z } from "zod";
import type { GetAppointment } from "../../../application/use-cases/appointments/get-appointment.use-case";
import { InvalidBooking } from "../../../entities/errors/appointment";
import type { Appointment } from "../../../entities/models/appointment";
import type { Principal } from "../../../entities/models/principal";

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

export const getAppointmentController =
  (get: GetAppointment) => async (principal: Principal, id: unknown) => {
    const parsed = z.uuid().safeParse(id);
    if (!parsed.success) throw new InvalidBooking();
    return present(await get(principal, parsed.data));
  };
