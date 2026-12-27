import { z } from "zod";
import type { Principal } from "@/src/modules/authentication/public";
import type { ListAvailability } from "@/src/modules/appointment-management/application/use-cases/list-availability.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Interval } from "@/src/modules/appointment-management/entities/appointment";

const input = z.object({
  serviceId: z.string().min(1),
  workerId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  excludeAppointmentId: z.string().min(1).optional(),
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
  (list: ListAvailability) =>
  async (query: unknown, principal?: Principal | null) => {
    const parsed = input.safeParse(query);
    if (!parsed.success) throw new InvalidBooking("invalid_availability");
    return present(await list(parsed.data, principal));
  };
