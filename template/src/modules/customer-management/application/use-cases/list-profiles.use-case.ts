import { Forbidden } from "../../../../core/errors";
import type { Principal } from "../../../authentication/public";
import { canListProfiles } from "../../entities/access";
import type { CustomerRepository } from "../repositories/customer.repository.interface";

export const listProfiles =
  (customers: CustomerRepository) => async (principal: Principal) => {
    if (!canListProfiles(principal)) throw new Forbidden();
    return customers.listProfiles();
  };

export type ListProfiles = ReturnType<typeof listProfiles>;
