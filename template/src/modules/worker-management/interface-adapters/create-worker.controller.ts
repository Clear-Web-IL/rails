import { z } from "zod";
import type { CreateWorker } from "@/src/modules/worker-management/application/use-cases/create-worker.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";

const input = z.object({
  names: z.object({
    en: z.string().min(1),
    he: z.string().optional(),
  }),
  phone: z.string().optional(),
  image: z.string().optional(),
  bio: z.string().optional(),
});

export const createWorkerController =
  (create: CreateWorker) => async (principal: Principal, body: unknown) => {
    const parsed = input.safeParse(body);
    if (!parsed.success) throw new InvalidBooking("invalid_worker");
    return create(principal, parsed.data);
  };
