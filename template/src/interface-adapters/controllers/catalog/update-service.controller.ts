import { z } from "zod";
import type { UpdateService } from "../../../application/use-cases/catalog/update-service.use-case";
import { InvalidBooking } from "../../../entities/errors/appointment";
import type { Principal } from "../../../entities/models/principal";

const input = z
  .object({
    name: z.string().min(1).optional(),
    durationMinutes: z.number().int().positive().optional(),
  })
  .refine(
    (value) => value.name !== undefined || value.durationMinutes !== undefined,
  );

export const updateServiceController =
  (update: UpdateService) =>
  async (principal: Principal, id: unknown, body: unknown) => {
    const parsedId = z.string().min(1).safeParse(id);
    const parsed = input.safeParse(body);
    if (!parsedId.success || !parsed.success) throw new InvalidBooking();
    return update(principal, parsedId.data, parsed.data);
  };
