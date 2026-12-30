import { z } from "zod";
import type { ListSchedule } from "@/src/modules/appointment-management/application/use-cases/list-schedule.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";
import type { Principal } from "@/src/modules/authentication/public";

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
    if (!parsed.success) throw new InvalidBooking("invalid_schedule");
    return {
      appointments: (await list(principal, parsed.data)).map(present),
    };
  };
