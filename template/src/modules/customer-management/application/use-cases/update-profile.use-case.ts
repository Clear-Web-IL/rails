import {
  Forbidden,
  InvalidBooking,
  UnknownCustomer,
} from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";
import { canReadProfile } from "@/src/modules/customer-management/entities/access";
import { namedProfile } from "@/src/modules/customer-management/entities/profile";
import type {
  CustomerRepository,
  CustomerUpdate,
} from "@/src/modules/customer-management/application/repositories/customer.repository.interface";

export const updateProfile =
  (customers: CustomerRepository) =>
  async (principal: Principal, id: string, update: CustomerUpdate) => {
    if (!canReadProfile(principal, id)) {
      if (principal.role === "customer") throw new UnknownCustomer();
      throw new Forbidden();
    }
    if (update.displayName === undefined && update.phone === undefined) {
      throw new InvalidBooking("invalid_customer_profile");
    }
    const current = await customers.getProfile(id);
    if (!current) throw new UnknownCustomer();
    let next;
    try {
      next = namedProfile(
        current.id,
        update.displayName ?? current.displayName,
        update.phone ?? current.phone,
      );
    } catch (error) {
      if (error instanceof RangeError)
        throw new InvalidBooking("invalid_customer_profile");
      throw error;
    }
    return customers.saveProfile(next);
  };

export type UpdateProfile = ReturnType<typeof updateProfile>;
