import { z } from "zod";
import type { CreateService } from "@/src/modules/service-management/application/use-cases/create-service.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";

const input = z.object({
  names: z.object({
    en: z.string().min(1),
    he: z.string().optional(),
  }),
  durationMinutes: z.number().int().positive(),
  price: z.number().optional(),
  image: z.string().optional(),
  description: z.string().optional(),
});

export const createServiceController =
  (create: CreateService) => async (principal: Principal, body: unknown) => {
    const parsed = input.safeParse(body);
    if (!parsed.success) throw new InvalidBooking("invalid_service");
    return create(principal, parsed.data);
  };
