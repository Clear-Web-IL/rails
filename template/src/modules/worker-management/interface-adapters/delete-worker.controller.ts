import { z } from "zod";
import type { DeleteWorker } from "@/src/modules/worker-management/application/use-cases/delete-worker.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";

export const deleteWorkerController =
  (remove: DeleteWorker) => async (principal: Principal, id: unknown) => {
    const parsedId = z.string().min(1).safeParse(id);
    if (!parsedId.success) throw new InvalidBooking("invalid_worker");
    return remove(principal, parsedId.data);
  };
