import type { AssignmentRepository } from "@/src/modules/worker-management/application/repositories/assignment.repository.interface";
import { seededAssignments } from "@/src/modules/worker-management/infrastructure/seed";

export class MemoryAssignments implements AssignmentRepository {
  private readonly assignments = new Map<string, string[]>(
    Object.entries(seededAssignments).map(([id, workerIds]) => [
      id,
      [...workerIds],
    ]),
  );

  async forIdentity(identityId: string) {
    return [...(this.assignments.get(identityId) ?? [])];
  }

  async assign(identityId: string, workerId: string) {
    const current = this.assignments.get(identityId) ?? [];
    if (!current.includes(workerId)) current.push(workerId);
    this.assignments.set(identityId, current);
  }

  async removeWorker(workerId: string) {
    for (const [identityId, workerIds] of this.assignments) {
      this.assignments.set(
        identityId,
        workerIds.filter((id) => id !== workerId),
      );
    }
  }
}
