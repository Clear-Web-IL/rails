import { z } from "zod";
import type { UpdateWorker } from "@/src/modules/worker-management/application/use-cases/update-worker.use-case";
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
    phone: z.string().optional(),
    image: z.string().optional(),
    bio: z.string().optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.names !== undefined ||
      value.phone !== undefined ||
      value.image !== undefined ||
      value.bio !== undefined,
  );

export const updateWorkerController =
  (update: UpdateWorker) =>
  async (principal: Principal, id: unknown, body: unknown) => {
    const parsedId = z.string().min(1).safeParse(id);
    const parsed = input.safeParse(body);
    if (!parsedId.success || !parsed.success)
      throw new InvalidBooking("invalid_worker_update");
    return update(principal, parsedId.data, parsed.data);
  };
