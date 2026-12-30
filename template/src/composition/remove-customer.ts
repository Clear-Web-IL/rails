import type { IdentityRepository } from "@/src/modules/authentication/public";
import type { Principal } from "@/src/modules/authentication/public";
import type { DeleteCustomer } from "@/src/modules/customer-management/application/use-cases/delete-customer.use-case";

export const removeCustomer =
  (remove: DeleteCustomer, identities: IdentityRepository) =>
  async (principal: Principal, id: string) => {
    const profile = await remove(principal, id);
    await identities.deleteAccount(id);
    return profile;
  };

export type RemoveCustomer = ReturnType<typeof removeCustomer>;
