import { Forbidden } from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";
import { canListProfiles } from "@/src/modules/customer-management/entities/access";
import type { CustomerRepository } from "@/src/modules/customer-management/application/repositories/customer.repository.interface";

export const listProfiles =
  (customers: CustomerRepository) => async (principal: Principal) => {
    if (!canListProfiles(principal)) throw new Forbidden();
    return customers.listProfiles();
  };

export type ListProfiles = ReturnType<typeof listProfiles>;
