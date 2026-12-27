import { z } from "zod";
import type { GetAppointment } from "@/src/modules/appointment-management/application/use-cases/get-appointment.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";
import type { Principal } from "@/src/modules/authentication/public";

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
    if (!parsed.success) throw new InvalidBooking("invalid_appointment");
    return present(await get(principal, parsed.data));
  };
