import { z } from "zod";
import type { ListSchedule } from "../../../application/use-cases/appointments/list-schedule.use-case";
import { InvalidBooking } from "../../../entities/errors/appointment";
import type { Appointment } from "../../../entities/models/appointment";
import type { Principal } from "../../../entities/models/principal";

const input = z.object({
  workerId: z.string().min(1),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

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

export const listScheduleController =
  (list: ListSchedule) =>
  async (principal: Principal, query: unknown) => {
    const parsed = input.safeParse(query);
    if (!parsed.success) throw new InvalidBooking();
    return {
      appointments: (await list(principal, parsed.data)).map(present),
    };
  };
