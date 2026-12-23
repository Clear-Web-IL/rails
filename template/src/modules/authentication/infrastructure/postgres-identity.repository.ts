import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { AccountExists } from "@/src/core/errors";
import type { Database } from "@/src/core/database";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import type { Identity, Role } from "@/src/modules/authentication/entities/principal";
import {
  identities,
  recoveries,
  sessions,
} from "@/src/modules/authentication/infrastructure/schema";
import {
  hashPassword,
  verifyPassword,
} from "@/src/modules/authentication/infrastructure/password";
import { hashToken } from "@/src/modules/authentication/infrastructure/token";

function roleOf(value: string): Role | null {
  if (value === "customer" || value === "worker" || value === "administrator") {
    return value;
  }
  return null;
}

export class PostgresIdentity implements IdentityRepository {
  private readonly demo: boolean;
  private readonly clock: () => number;

  constructor(
    private readonly database: Database,
    options: { demo?: boolean; clock?: () => number } = {},
  ) {
    this.demo = options.demo ?? true;
    this.clock = options.clock ?? Date.now;
  }

  async findByToken(token: string) {
    const hashed = hashToken(token);
    const [session] = await this.database.db
      .select()
      .from(sessions)
      .where(eq(sessions.tokenHash, hashed));
    if (session) {
      if (session.expiresAt <= this.clock()) {
        await this.database.db
          .delete(sessions)
          .where(eq(sessions.tokenHash, hashed));
        return null;
      }
      return this.identityById(session.identityId);
    }
    if (!this.demo) return null;
    const [row] = await this.database.db
      .select()
      .from(identities)
      .where(eq(identities.tokenHash, hashed));
    const role = row ? roleOf(row.role) : null;
    if (!row || !role) return null;
    const identity: Identity = { id: row.id, role };
    return identity;
  }

  async findByEmail(email: string) {
    const [row] = await this.database.db
      .select()
      .from(identities)
      .where(eq(identities.email, email));
    const role = row ? roleOf(row.role) : null;
    if (!row || !role) return null;
    return { id: row.id, role, email: row.email };
  }

  async createAccount(account: {
    role: Role;
    email: string;
    password: string;
  }) {
    if (await this.findByEmail(account.email)) throw new AccountExists();
    const id = randomUUID();
    try {
      await this.database.db.insert(identities).values({
        id,
        role: account.role,
        tokenHash: null,
        email: account.email,
        passwordHash: await hashPassword(account.password),
      });
    } catch {
      throw new AccountExists();
    }
    return { id, role: account.role };
  }

  async authenticate(email: string, password: string) {
    const [row] = await this.database.db
      .select()
      .from(identities)
      .where(eq(identities.email, email));
    const role = row ? roleOf(row.role) : null;
    if (!row || !role || !row.passwordHash) return null;
    if (!(await verifyPassword(password, row.passwordHash))) return null;
    return { id: row.id, role };
  }

  async createSession(identityId: string, expiresAt: number) {
    const token = randomBytes(32).toString("hex");
    await this.database.db.insert(sessions).values({
      tokenHash: hashToken(token),
      identityId,
      expiresAt,
    });
    return token;
  }

  async deleteSession(token: string) {
    await this.database.db
      .delete(sessions)
      .where(eq(sessions.tokenHash, hashToken(token)));
  }

  async deleteSessionsFor(identityId: string) {
    await this.database.db
      .delete(sessions)
      .where(eq(sessions.identityId, identityId));
  }

  async createRecovery(identityId: string, expiresAt: number) {
    const token = randomBytes(32).toString("hex");
    await this.database.db.insert(recoveries).values({
      tokenHash: hashToken(token),
      identityId,
      expiresAt,
    });
    return token;
  }

  async consumeRecovery(token: string, now: number) {
    const hashed = hashToken(token);
    const [row] = await this.database.db
      .select()
      .from(recoveries)
      .where(and(eq(recoveries.tokenHash, hashed), isNull(recoveries.usedAt)));
    if (!row || row.expiresAt <= now) return null;
    await this.database.db
      .update(recoveries)
      .set({ usedAt: now })
      .where(eq(recoveries.tokenHash, hashed));
    return row.identityId;
  }

  async updatePassword(id: string, password: string) {
    await this.database.db
      .update(identities)
      .set({ passwordHash: await hashPassword(password) })
      .where(eq(identities.id, id));
  }

  private async identityById(id: string) {
    const [row] = await this.database.db
      .select()
      .from(identities)
      .where(eq(identities.id, id));
    const role = row ? roleOf(row.role) : null;
    if (!row || !role) return null;
    return { id: row.id, role };
  }
}
