import type { IGetServicesUseCase } from "@/src/application/use-cases/services/get-services.use-case";
import type { Service } from "@/src/entities/models/service";

export type IGetServicesController = ReturnType<typeof getServicesController>;

function present(service: Service) {
  return {
    id: service.id,
    names: service.names,
    durationMinutes: service.durationMinutes,
    price: service.price,
    image: service.image,
    description: service.description,
  };
}

export const getServicesController =
  (getServices: IGetServicesUseCase) =>
  async (): Promise<{ timeZone: string; services: ReturnType<typeof present>[] }> => {
    const catalog = await getServices();
    return {
      timeZone: catalog.timeZone,
      services: catalog.services.map(present),
    };
  };
