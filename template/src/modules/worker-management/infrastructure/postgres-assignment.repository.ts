import { eq } from "drizzle-orm";
import type { Database } from "../../../core/database";
import type { AssignmentRepository } from "../application/repositories/assignment.repository.interface";
import { staffAssignments } from "./schema";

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
