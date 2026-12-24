import type { IdentifyCaller } from "@/src/modules/authentication/public";
import type { Principal } from "@/src/modules/authentication/public";
import type { AssignmentRepository } from "@/src/modules/worker-management/public";

export const identifyPrincipal =
  (identify: IdentifyCaller, assignments: AssignmentRepository) =>
  async (token: string | null): Promise<Principal> => {
    const identity = await identify(token);
    return {
      id: identity.id,
      role: identity.role,
      workerIds: await assignments.forIdentity(identity.id),
      guest: identity.guest === true,
    };
  };

export type IdentifyPrincipal = ReturnType<typeof identifyPrincipal>;
