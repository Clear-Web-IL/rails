import type { IClockService } from "@/src/application/services/clock.service.interface";
import { healthSchema, type Health } from "@/src/entities/models/health";

export type IGetHealthUseCase = ReturnType<typeof getHealthUseCase>;

export const getHealthUseCase =
  (clockService: IClockService) => async (): Promise<Health> => {
    return healthSchema.parse({
      status: "ok",
      checkedAt: new Date(clockService.now()).toISOString(),
    });
  };
