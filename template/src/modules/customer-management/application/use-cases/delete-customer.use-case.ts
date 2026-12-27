import {
  ChangeRejected,
  Forbidden,
  UnknownCustomer,
} from "@/src/core/errors";
import { canAdminister, type Principal } from "@/src/modules/authentication/public";
import type {
  CustomerRepository,
  CustomerUsage,
} from "@/src/modules/customer-management/application/repositories/customer.repository.interface";

export const deleteCustomer =
  (customers: CustomerRepository, usage: CustomerUsage) =>
  async (principal: Principal, id: string) => {
    if (!canAdminister(principal)) throw new Forbidden();
    const current = await customers.getProfile(id);
    if (!current) throw new UnknownCustomer();
    if (await usage.customerInUse(id)) throw new ChangeRejected("catalog_in_use");
    const removed = await customers.deleteProfile(id);
    if (!removed) throw new UnknownCustomer();
    return current;
  };

export type DeleteCustomer = ReturnType<typeof deleteCustomer>;
