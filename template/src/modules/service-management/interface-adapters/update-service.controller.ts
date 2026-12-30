import { z } from "zod";
import type { UpdateService } from "@/src/modules/service-management/application/use-cases/update-service.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";

const input = z
  .object({
    name: z.string().min(1).optional(),
    names: z
      .object({
        en: z.string().min(1).optional(),
        he: z.string().optional(),
      })
      .optional(),
    durationMinutes: z.number().int().positive().optional(),
    price: z.number().optional(),
    image: z.string().optional(),
    description: z.string().optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.names !== undefined ||
      value.durationMinutes !== undefined ||
      value.price !== undefined ||
      value.image !== undefined ||
      value.description !== undefined,
  );

export const updateServiceController =
  (update: UpdateService) =>
  async (principal: Principal, id: unknown, body: unknown) => {
    const parsedId = z.string().min(1).safeParse(id);
    const parsed = input.safeParse(body);
    if (!parsedId.success || !parsed.success)
      throw new InvalidBooking("invalid_service_update");
    return update(principal, parsedId.data, parsed.data);
  };
