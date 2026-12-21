import { z } from "zod";
import type { RescheduleAppointment } from "../../../application/use-cases/appointments/reschedule-appointment.use-case";
import { InvalidBooking } from "../../../entities/errors/appointment";
import type { Appointment } from "../../../entities/models/appointment";
import type { Principal } from "../../../entities/models/principal";

const input = z.object({ start: z.iso.datetime({ offset: true }) });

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

export const rescheduleAppointmentController =
  (reschedule: RescheduleAppointment) =>
  async (principal: Principal, id: unknown, body: unknown) => {
    const parsedId = z.uuid().safeParse(id);
    if (!parsedId.success) throw new InvalidBooking();
    const parsed = input.safeParse(body);
    if (!parsed.success) throw new InvalidBooking();
    const start = Date.parse(parsed.data.start);
    if (!Number.isFinite(start)) throw new InvalidBooking();
    return present(await reschedule(principal, parsedId.data, start));
  };
