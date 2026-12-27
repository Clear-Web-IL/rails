import type { IGetHealthUseCase } from "@/src/application/use-cases/health/get-health.use-case";
import type { Health } from "@/src/entities/models/health";

export type IGetHealthController = ReturnType<typeof getHealthController>;

export const getHealthController =
  (getHealth: IGetHealthUseCase) => async (): Promise<Health> => {
    return getHealth();
  };
