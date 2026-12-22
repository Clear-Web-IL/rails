import type { IdentifyCaller } from "../modules/authentication/public";
import type { Principal } from "../modules/authentication/public";
import type { AssignmentRepository } from "../modules/worker-management/public";

export const identifyPrincipal =
  (identify: IdentifyCaller, assignments: AssignmentRepository) =>
  async (token: string | null): Promise<Principal> => {
    const identity = await identify(token);
    return {
      id: identity.id,
      role: identity.role,
      workerIds: await assignments.forIdentity(identity.id),
    };
  };

export type IdentifyPrincipal = ReturnType<typeof identifyPrincipal>;
