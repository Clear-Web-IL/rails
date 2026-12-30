import { z } from "zod";
import { InvalidBooking } from "@/src/core/errors";
import type { Principal } from "@/src/modules/authentication/public";
import type { DeleteCustomer } from "@/src/modules/customer-management/application/use-cases/delete-customer.use-case";

export const deleteCustomerController =
  (remove: DeleteCustomer) => async (principal: Principal, id: unknown) => {
    const parsedId = z.string().min(1).safeParse(id);
    if (!parsedId.success) throw new InvalidBooking("invalid_customer");
    return remove(principal, parsedId.data);
  };
