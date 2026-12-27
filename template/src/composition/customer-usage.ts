import type { AppointmentsRepository } from "@/src/modules/appointment-management/public";
import type { CustomerUsage } from "@/src/modules/customer-management/public";

export function appointmentCustomerUsage(
  repository: AppointmentsRepository,
): CustomerUsage {
  return {
    async customerInUse(id) {
      return (await repository.listAll()).some((item) => item.ownerId === id);
    },
  };
}

export const unusedCustomer: CustomerUsage = {
  async customerInUse() {
    return false;
  },
};
