import type { AppointmentsRepository } from "@/src/modules/appointment-management/public";
import type { ServiceUsage } from "@/src/modules/service-management/application/repositories/service.repository.interface";
import type { WorkerUsage } from "@/src/modules/worker-management/application/repositories/worker.repository.interface";

export function appointmentCatalogUsage(
  repository: AppointmentsRepository,
): ServiceUsage & WorkerUsage {
  return {
    async serviceInUse(id) {
      return (await repository.listAll()).some((item) => item.serviceId === id);
    },
    async workerInUse(id) {
      return (await repository.listAll()).some((item) => item.workerId === id);
    },
  };
}

export const unusedCatalog: ServiceUsage & WorkerUsage = {
  async serviceInUse() {
    return false;
  },
  async workerInUse() {
    return false;
  },
};
