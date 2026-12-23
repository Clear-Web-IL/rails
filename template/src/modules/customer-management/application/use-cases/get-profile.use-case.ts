import { Forbidden, UnknownCustomer } from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";
import { canReadOwnProfile, canReadProfile } from "@/src/modules/customer-management/entities/access";
import type { CustomerRepository } from "@/src/modules/customer-management/application/repositories/customer.repository.interface";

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
