import { z } from "zod";

import type { IGetAvailabilityUseCase } from "@/src/application/use-cases/appointments/get-availability.use-case";
import { InputParseError } from "@/src/entities/errors/common";
import { isCalendarDate } from "@/src/entities/models/availability";

const querySchema = z.strictObject({
  serviceId: z.string().min(1),
  date: z.string().refine(isCalendarDate),
  workerId: z.string().min(1).optional(),
});

export type IGetAvailabilityController = ReturnType<
  typeof getAvailabilityController
>;

export const getAvailabilityController =
  (getAvailability: IGetAvailabilityUseCase) => async (input: unknown) => {
    const parsed = querySchema.safeParse(input);
    if (!parsed.success) {
      throw new InputParseError("Invalid availability query", {
        cause: parsed.error,
      });
    }

    const slots = await getAvailability(parsed.data);
    return { slots: slots.map(({ start, end }) => ({ start, end })) };
  };
