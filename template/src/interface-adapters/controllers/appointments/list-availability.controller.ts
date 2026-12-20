import { z } from "zod";
import type { ListAvailability } from "../../../application/use-cases/appointments/list-availability.use-case";
import { InvalidBooking } from "../../../entities/errors/appointment";
import type { Interval } from "../../../entities/models/appointment";

const input = z.object({
  serviceId: z.string().min(1),
  workerId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

function present(slots: Interval[]) {
  return {
    slots: slots.map(({ start, end }) => ({
      start: new Date(start).toISOString(),
      end: new Date(end).toISOString(),
    })),
  };
}

export const listAvailabilityController =
  (list: ListAvailability) => async (query: unknown) => {
    const parsed = input.safeParse(query);
    if (!parsed.success) throw new InvalidBooking();
    return present(await list(parsed.data));
  };
