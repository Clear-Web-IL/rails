import { z } from "zod";
import type { ReplaceWorkerHours } from "../../../application/use-cases/catalog/replace-worker-hours.use-case";
import { InvalidBooking } from "../../../entities/errors/appointment";
import type { Principal } from "../../../entities/models/principal";

const hours = z.object({
  weekday: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
  ]),
  startMinute: z.number().int(),
  endMinute: z.number().int(),
});

const input = z.object({ hours: z.array(hours) });

export const replaceWorkerHoursController =
  (replace: ReplaceWorkerHours) =>
  async (principal: Principal, id: unknown, body: unknown) => {
    const parsedId = z.string().min(1).safeParse(id);
    const parsed = input.safeParse(body);
    if (!parsedId.success || !parsed.success) throw new InvalidBooking();
    return replace(principal, parsedId.data, parsed.data.hours);
  };
