import { Forbidden, InvalidBooking } from "@/src/core/errors";
import { canAdminister, type Principal } from "@/src/modules/authentication/public";
import {
  namedService,
  type ServiceNames,
} from "@/src/modules/service-management/entities/service";
import type { ServiceRepository } from "@/src/modules/service-management/application/repositories/service.repository.interface";

export const createService =
  (services: ServiceRepository) =>
  async (
    principal: Principal,
    input: {
      names: Partial<ServiceNames>;
      durationMinutes: number;
      price?: number;
      image?: string;
      description?: string;
    },
  ) => {
    if (!canAdminister(principal)) throw new Forbidden();
    try {
      const service = namedService(
        crypto.randomUUID(),
        input.names.en ?? "",
        input.durationMinutes,
        input.names,
        input,
      );
      return await services.createService({
        id: service.id,
        names: service.names,
        durationMinutes: service.durationMinutes,
        price: service.price,
        image: service.image,
        description: service.description,
      });
    } catch (error) {
      if (error instanceof RangeError)
        throw new InvalidBooking("invalid_service");
      throw error;
    }
  };

export type CreateService = ReturnType<typeof createService>;
