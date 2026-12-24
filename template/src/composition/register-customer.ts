import type { CustomerRepository } from "@/src/modules/customer-management/public";
import { namedProfile } from "@/src/modules/customer-management/entities/profile";
import type { RegisterAccount } from "@/src/modules/authentication/public";

export const registerCustomer =
  (register: RegisterAccount, customers: CustomerRepository) =>
  async (input: {
    email?: string;
    identifier?: string;
    password: string;
    verificationToken?: string;
    displayName?: string;
  }) => {
    const created = await register(input);
    await customers.saveProfile(
      namedProfile(
        created.identity.id,
        (input.displayName?.trim() || input.identifier || input.email || "Customer").slice(0, 80),
        "",
      ),
    );
    return created;
  };

export type RegisterCustomer = ReturnType<typeof registerCustomer>;
