import { eq } from "drizzle-orm";
import type { Database } from "@/src/core/database";
import type { AssignmentRepository } from "@/src/modules/worker-management/application/repositories/assignment.repository.interface";
import { staffAssignments } from "@/src/modules/worker-management/infrastructure/schema";

export class PostgresAssignments implements AssignmentRepository {
  constructor(private readonly database: Database) {}

  async forIdentity(identityId: string) {
    const rows = await this.database.db
      .select()
      .from(staffAssignments)
      .where(eq(staffAssignments.identityId, identityId));
    return rows.map((row) => row.workerId);
  }

  async assign(identityId: string, workerId: string) {
    await this.database.client`
      insert into staff_assignments (identity_id, worker_id)
      values (${identityId}, ${workerId})
      on conflict (identity_id, worker_id) do nothing
    `;
  }

  async removeWorker(workerId: string) {
    await this.database.db
      .delete(staffAssignments)
      .where(eq(staffAssignments.workerId, workerId));
  }
}
