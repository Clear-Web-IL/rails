import type { AssignmentRepository } from "@/src/modules/worker-management/public";
import type { CreateAccount } from "@/src/modules/authentication/application/use-cases/create-account.use-case";
import type { Principal } from "@/src/modules/authentication/public";

export const createStaffAccount =
  (create: CreateAccount, assignments?: AssignmentRepository) =>
  async (
    principal: Principal,
    input: { email: string; password: string; role: string; workerId?: string },
  ) => {
    const identity = await create(principal, input);
    if (identity.role === "worker" && input.workerId && assignments) {
      await assignments.assign(identity.id, input.workerId);
    }
    return identity;
  };

export type CreateStaffAccount = ReturnType<typeof createStaffAccount>;
