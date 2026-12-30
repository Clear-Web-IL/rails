import { Forbidden, InvalidBooking } from "@/src/core/errors";
import { canAdminister, type Principal } from "@/src/modules/authentication/public";
import {
  namedWorker,
  type WorkerNames,
} from "@/src/modules/worker-management/entities/hours";
import type { WorkerRepository } from "@/src/modules/worker-management/application/repositories/worker.repository.interface";

export const createWorker =
  (workers: WorkerRepository) =>
  async (
    principal: Principal,
    input: {
      names: Partial<WorkerNames>;
      phone?: string;
      image?: string;
      bio?: string;
    },
  ) => {
    if (!canAdminister(principal)) throw new Forbidden();
    try {
      const worker = namedWorker(
        crypto.randomUUID(),
        input.names.en ?? "",
        [],
        input.names,
        input,
      );
      return await workers.createWorker({
        id: worker.id,
        names: worker.names,
        phone: worker.phone,
        image: worker.image,
        bio: worker.bio,
      });
    } catch (error) {
      if (error instanceof RangeError)
        throw new InvalidBooking("invalid_worker");
      throw error;
    }
  };

export type CreateWorker = ReturnType<typeof createWorker>;
