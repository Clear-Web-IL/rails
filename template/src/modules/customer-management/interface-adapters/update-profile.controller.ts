import { z } from "zod";
import { InvalidBooking } from "../../../core/errors";
import type { Principal } from "../../authentication/public";
import type { UpdateProfile } from "../application/use-cases/update-profile.use-case";

const input = z
  .object({
    displayName: z.string().optional(),
    phone: z.string().optional(),
  })
  .refine(
    (value) => value.displayName !== undefined || value.phone !== undefined,
  );

export const updateProfileController =
  (update: UpdateProfile) =>
  async (principal: Principal, id: unknown, body: unknown) => {
    const parsedId = z.string().min(1).safeParse(id);
    const parsed = input.safeParse(body);
    if (!parsedId.success || !parsed.success) throw new InvalidBooking();
    return update(principal, parsedId.data, parsed.data);
  };
