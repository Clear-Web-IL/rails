import { z } from "zod";
import type { DeleteService } from "@/src/modules/service-management/application/use-cases/delete-service.use-case";
import { InvalidBooking } from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";

export const deleteServiceController =
  (remove: DeleteService) => async (principal: Principal, id: unknown) => {
    const parsedId = z.string().min(1).safeParse(id);
    if (!parsedId.success) throw new InvalidBooking("invalid_service");
    return remove(principal, parsedId.data);
  };
