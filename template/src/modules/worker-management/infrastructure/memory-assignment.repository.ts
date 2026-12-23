import type { AssignmentRepository } from "@/src/modules/worker-management/application/repositories/assignment.repository.interface";
import { seededAssignments } from "@/src/modules/worker-management/infrastructure/seed";

export class MemoryAssignments implements AssignmentRepository {
  async forIdentity(identityId: string) {
    return seededAssignments[identityId] ?? [];
  }
}
