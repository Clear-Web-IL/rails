import type { IClockService } from "@/src/application/services/clock.service.interface";
import type { IGetHealthUseCase } from "@/src/application/use-cases/health/get-health.use-case";
import type { IGetHealthController } from "@/src/interface-adapters/controllers/health/get-health.controller";

export const DI_SYMBOLS = {
  IClockService: Symbol.for("IClockService"),
  IGetHealthUseCase: Symbol.for("IGetHealthUseCase"),
  IGetHealthController: Symbol.for("IGetHealthController"),
} as const;

export interface DI_RETURN_TYPES {
  IClockService: IClockService;
  IGetHealthUseCase: IGetHealthUseCase;
  IGetHealthController: IGetHealthController;
}
