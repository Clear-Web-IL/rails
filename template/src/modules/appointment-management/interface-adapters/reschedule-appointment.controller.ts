import { z } from "zod";
import type { RescheduleAppointment } from "@/src/modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";
import type { Principal } from "@/src/modules/authentication/public";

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
    if (!parsedId.success) throw new InvalidBooking("invalid_reschedule");
    const parsed = input.safeParse(body);
    if (!parsed.success) throw new InvalidBooking("invalid_reschedule");
    const start = Date.parse(parsed.data.start);
    if (!Number.isFinite(start)) throw new InvalidBooking("invalid_start");
    return present(await reschedule(principal, parsedId.data, start));
  };
