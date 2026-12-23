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
}
