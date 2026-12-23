import { randomBytes, randomUUID } from "node:crypto";
import { AccountExists } from "@/src/core/errors";
import type {
  AccountRecord,
  IdentityRepository,
} from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import type { Identity, Role } from "@/src/modules/authentication/entities/principal";
import { seededIdentities } from "@/src/modules/authentication/infrastructure/seed";
import {
  hashPassword,
  verifyPassword,
} from "@/src/modules/authentication/infrastructure/password";
import { hashToken } from "@/src/modules/authentication/infrastructure/token";

type MemoryAccount = {
  id: string;
  role: Role;
  email: string | null;
  passwordHash: string | null;
};

export class MemoryIdentity implements IdentityRepository {
  private readonly demo: boolean;
  private readonly clock: () => number;
  private readonly demoTokens = new Map<string, Identity>();
  private readonly accounts = new Map<string, MemoryAccount>();
  private readonly emails = new Map<string, string>();
  private readonly sessions = new Map<
    string,
    { identityId: string; expiresAt: number }
  >();
  private readonly recoveries = new Map<
    string,
    { identityId: string; expiresAt: number; used: boolean }
  >();

  constructor(options: { demo?: boolean; clock?: () => number } = {}) {
    this.demo = options.demo ?? true;
    this.clock = options.clock ?? Date.now;
    if (!this.demo) return;
    for (const entry of seededIdentities) {
      this.demoTokens.set(hashToken(entry.token), entry.identity);
      this.accounts.set(entry.identity.id, {
        id: entry.identity.id,
        role: entry.identity.role,
        email: null,
        passwordHash: null,
      });
    }
  }

  async findByToken(token: string) {
    const hashed = hashToken(token);
    const session = this.sessions.get(hashed);
    if (session) {
      if (session.expiresAt <= this.clock()) {
        this.sessions.delete(hashed);
        return null;
      }
      const account = this.accounts.get(session.identityId);
      return account ? { id: account.id, role: account.role } : null;
    }
    if (!this.demo) return null;
    return this.demoTokens.get(hashed) ?? null;
  }

  async findByEmail(email: string) {
    const id = this.emails.get(email);
    const account = id ? this.accounts.get(id) : undefined;
    return account
      ? { id: account.id, role: account.role, email: account.email }
      : null;
  }

  async createAccount(account: {
    role: Role;
    email: string;
    password: string;
  }) {
    if (this.emails.has(account.email)) throw new AccountExists();
    const stored: MemoryAccount = {
      id: randomUUID(),
      role: account.role,
      email: account.email,
      passwordHash: await hashPassword(account.password),
    };
    this.accounts.set(stored.id, stored);
    this.emails.set(account.email, stored.id);
    return { id: stored.id, role: stored.role };
  }

  async authenticate(email: string, password: string) {
    const record = await this.findByEmail(email);
    const account = record ? this.accounts.get(record.id) : undefined;
    if (!account?.passwordHash) return null;
    if (!(await verifyPassword(password, account.passwordHash))) return null;
    return { id: account.id, role: account.role };
  }

  async createSession(identityId: string, expiresAt: number) {
    const token = randomBytes(32).toString("hex");
    this.sessions.set(hashToken(token), { identityId, expiresAt });
    return token;
  }

  async deleteSession(token: string) {
    this.sessions.delete(hashToken(token));
  }

  async deleteSessionsFor(identityId: string) {
    for (const [hash, session] of this.sessions) {
      if (session.identityId === identityId) this.sessions.delete(hash);
    }
  }

  async createRecovery(identityId: string, expiresAt: number) {
    const token = randomBytes(32).toString("hex");
    this.recoveries.set(hashToken(token), {
      identityId,
      expiresAt,
      used: false,
    });
    return token;
  }

  async consumeRecovery(token: string, now: number) {
    const hashed = hashToken(token);
    const recovery = this.recoveries.get(hashed);
    if (!recovery || recovery.used || recovery.expiresAt <= now) return null;
    recovery.used = true;
    return recovery.identityId;
  }

  async updatePassword(id: string, password: string) {
    const account = this.accounts.get(id);
    if (!account) return;
    account.passwordHash = await hashPassword(password);
  }
}

export type { AccountRecord };
