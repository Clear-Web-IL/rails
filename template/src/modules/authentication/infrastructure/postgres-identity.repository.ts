import { eq } from "drizzle-orm";
import type { Database } from "@/src/core/database";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import type { Identity, Role } from "@/src/modules/authentication/entities/principal";
import { identities } from "@/src/modules/authentication/infrastructure/schema";
import { hashToken } from "@/src/modules/authentication/infrastructure/token";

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
    const identity: Identity = { id: row.id, role };
    return identity;
  }
}
