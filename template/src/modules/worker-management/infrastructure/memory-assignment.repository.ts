import type { AssignmentRepository } from "../application/repositories/assignment.repository.interface";
import { seededAssignments } from "./seed";

export class MemoryAssignments implements AssignmentRepository {
  async forIdentity(identityId: string) {
    return seededAssignments[identityId] ?? [];
  }
}
