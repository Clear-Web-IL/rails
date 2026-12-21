import { eq } from "drizzle-orm";
import type { IdentityRepository } from "../../application/repositories/identity.repository.interface";
import type { Principal, Role } from "../../entities/models/principal";
import type { Database } from "../db/connection";
import { identities, staffAssignments } from "../db/schema";
import { hashToken } from "../identity/token";

function roleOf(value: string): Role | null {
  if (value === "customer" || value === "worker" || value === "administrator") {
    return value;
  }
  return null;
}

export class PostgresIdentity implements IdentityRepository {
  constructor(private readonly database: Database) {}

  async findByToken(token: string) {
    const [row] = await this.database.db
      .select()
      .from(identities)
      .where(eq(identities.tokenHash, hashToken(token)));
    const role = row ? roleOf(row.role) : null;
    if (!row || !role) return null;
    const assignments = await this.database.db
      .select()
      .from(staffAssignments)
      .where(eq(staffAssignments.identityId, row.id));
    const principal: Principal = {
      id: row.id,
      role,
      workerIds: assignments.map((assignment) => assignment.workerId),
    };
    return principal;
  }
}
