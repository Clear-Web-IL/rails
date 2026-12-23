import { Forbidden, UnknownCustomer } from "../../../../core/errors";
import type { Principal } from "../../../authentication/public";
import { canReadOwnProfile, canReadProfile } from "../../entities/access";
import type { CustomerRepository } from "../repositories/customer.repository.interface";

export const getOwnProfile =
  (customers: CustomerRepository) => async (principal: Principal) => {
    if (!canReadOwnProfile(principal)) throw new Forbidden();
    const profile = await customers.getProfile(principal.id);
    if (!profile) throw new UnknownCustomer();
    return profile;
  };

export const getProfile =
  (customers: CustomerRepository) =>
  async (principal: Principal, id: string) => {
    if (!canReadProfile(principal, id)) {
      if (principal.role === "customer") throw new UnknownCustomer();
      throw new Forbidden();
    }
    const profile = await customers.getProfile(id);
    if (!profile) throw new UnknownCustomer();
    return profile;
  };

export type GetOwnProfile = ReturnType<typeof getOwnProfile>;
export type GetProfile = ReturnType<typeof getProfile>;
