import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, isNull, lt } from "drizzle-orm";
import { AccountExists } from "@/src/core/errors";
import type { Database } from "@/src/core/database";
import type { IdentityRepository } from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import type {
  IdentifierKind,
  OtpPurpose,
} from "@/src/modules/authentication/entities/account";
import { OTP_MAX_ATTEMPTS } from "@/src/modules/authentication/entities/account";
import type { Role } from "@/src/modules/authentication/entities/principal";
import {
  identifiers,
  identities,
  otpChallenges,
  recoveries,
  sessions,
  verifications,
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

function kindOf(value: string): IdentifierKind | null {
  if (value === "email" || value === "phone") return value;
  return null;
}

export class PostgresIdentity implements IdentityRepository {
  private readonly clock: () => number;

  constructor(
    private readonly database: Database,
    options: { clock?: () => number } = {},
  ) {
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
    return null;
  }

  async findByEmail(email: string) {
    const found = await this.findByIdentifier("email", email);
    if (!found) {
      const [row] = await this.database.db
        .select()
        .from(identities)
        .where(eq(identities.email, email));
      const role = row ? roleOf(row.role) : null;
      if (!row || !role) return null;
      return { id: row.id, role, email: row.email, guest: row.guest };
    }
    const identity = await this.identityById(found.identityId);
    if (!identity) return null;
    return {
      id: identity.id,
      role: identity.role,
      email,
      guest: identity.guest,
    };
  }

  async findByIdentifier(kind: IdentifierKind, value: string) {
    const [row] = await this.database.db
      .select()
      .from(identifiers)
      .where(and(eq(identifiers.kind, kind), eq(identifiers.value, value)));
    if (!row) return null;
    const identity = await this.identityById(row.identityId);
    if (!identity) return null;
    return {
      identityId: row.identityId,
      kind,
      value: row.value,
      verifiedAt: row.verifiedAt,
      guest: identity.guest === true,
    };
  }

  async createAccount(account: {
    role: Role;
    email: string;
    password: string;
  }) {
    return this.createRegisteredAccount({
      kind: "email",
      value: account.email,
      password: account.password,
      role: account.role,
    });
  }

  async createRegisteredAccount(account: {
    kind: IdentifierKind;
    value: string;
    password: string;
    role?: Role;
  }) {
    if (await this.findByIdentifier(account.kind, account.value)) {
      throw new AccountExists();
    }
    if (account.kind === "email" && (await this.findByEmail(account.value))) {
      throw new AccountExists();
    }
    const id = randomUUID();
    try {
      await this.database.db.insert(identities).values({
        id,
        role: account.role ?? "customer",
        email: account.kind === "email" ? account.value : null,
        passwordHash: await hashPassword(account.password),
        guest: false,
        lastSeenAt: this.clock(),
      });
      await this.database.db.insert(identifiers).values({
        id: randomUUID(),
        identityId: id,
        kind: account.kind,
        value: account.value,
        verifiedAt: this.clock(),
      });
    } catch {
      throw new AccountExists();
    }
    return { id, role: account.role ?? "customer", guest: false };
  }

  async createGuest(kind: IdentifierKind, value: string) {
    const existing = await this.findByIdentifier(kind, value);
    if (existing) {
      if (!existing.guest) throw new AccountExists();
      await this.database.db
        .update(identities)
        .set({ lastSeenAt: this.clock() })
        .where(eq(identities.id, existing.identityId));
      return { id: existing.identityId, role: "customer" as const, guest: true };
    }
    const id = randomUUID();
    await this.database.db.insert(identities).values({
      id,
      role: "customer",
      email: kind === "email" ? value : null,
      passwordHash: null,
      guest: true,
      lastSeenAt: this.clock(),
    });
    await this.database.db.insert(identifiers).values({
      id: randomUUID(),
      identityId: id,
      kind,
      value,
      verifiedAt: this.clock(),
    });
    return { id, role: "customer" as const, guest: true };
  }

  async addIdentifier(
    identityId: string,
    kind: IdentifierKind,
    value: string,
    verifiedAt: number,
  ) {
    if (await this.findByIdentifier(kind, value)) throw new AccountExists();
    const identity = await this.identityById(identityId);
    if (!identity || identity.guest) throw new AccountExists();
    await this.database.db.insert(identifiers).values({
      id: randomUUID(),
      identityId,
      kind,
      value,
      verifiedAt,
    });
    if (kind === "email") {
      await this.database.db
        .update(identities)
        .set({ email: value })
        .where(and(eq(identities.id, identityId), isNull(identities.email)));
    }
  }

  async authenticate(email: string, password: string) {
    return this.authenticateIdentifier("email", email, password);
  }

  async authenticateIdentifier(
    kind: IdentifierKind,
    value: string,
    password: string,
  ) {
    const found = await this.findByIdentifier(kind, value);
    const id = found?.identityId;
    const [row] = id
      ? await this.database.db
          .select()
          .from(identities)
          .where(eq(identities.id, id))
      : kind === "email"
        ? await this.database.db
            .select()
            .from(identities)
            .where(eq(identities.email, value))
        : [];
    const role = row ? roleOf(row.role) : null;
    if (!row || !role || !row.passwordHash || row.guest) return null;
    if (!(await verifyPassword(password, row.passwordHash))) return null;
    return { id: row.id, role, guest: false };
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

  async deleteAccount(id: string) {
    const identity = await this.identityById(id);
    if (!identity || identity.role !== "customer") return false;
    await this.deleteSessionsFor(id);
    await this.database.db.delete(recoveries).where(eq(recoveries.identityId, id));
    await this.database.db
      .delete(identifiers)
      .where(eq(identifiers.identityId, id));
    const removed = await this.database.db
      .delete(identities)
      .where(and(eq(identities.id, id), eq(identities.role, "customer")))
      .returning();
    return removed.length > 0;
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

  async saveOtp(challenge: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    code: string;
    expiresAt: number;
  }) {
    await this.database.db.insert(otpChallenges).values({
      id: randomUUID(),
      kind: challenge.kind,
      value: challenge.value,
      purpose: challenge.purpose,
      codeHash: hashToken(challenge.code),
      expiresAt: challenge.expiresAt,
      attempts: 0,
    });
  }

  async consumeOtp(challenge: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    code: string;
    now: number;
  }) {
    const rows = await this.database.db
      .select()
      .from(otpChallenges)
      .where(
        and(
          eq(otpChallenges.kind, challenge.kind),
          eq(otpChallenges.value, challenge.value),
          eq(otpChallenges.purpose, challenge.purpose),
          isNull(otpChallenges.consumedAt),
        ),
      );
    const row = rows.sort((a, b) => b.expiresAt - a.expiresAt)[0];
    if (!row || row.expiresAt <= challenge.now) return false;
    const attempts = row.attempts + 1;
    await this.database.db
      .update(otpChallenges)
      .set({ attempts })
      .where(eq(otpChallenges.id, row.id));
    if (attempts > OTP_MAX_ATTEMPTS) return false;
    if (row.codeHash !== hashToken(challenge.code)) return false;
    await this.database.db
      .update(otpChallenges)
      .set({ consumedAt: challenge.now })
      .where(eq(otpChallenges.id, row.id));
    return true;
  }

  async createVerification(input: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    expiresAt: number;
  }) {
    const token = randomBytes(32).toString("hex");
    await this.database.db.insert(verifications).values({
      tokenHash: hashToken(token),
      kind: input.kind,
      value: input.value,
      purpose: input.purpose,
      expiresAt: input.expiresAt,
    });
    return token;
  }

  async consumeVerification(token: string, purpose: OtpPurpose, now: number) {
    const hashed = hashToken(token);
    const [row] = await this.database.db
      .select()
      .from(verifications)
      .where(and(eq(verifications.tokenHash, hashed), isNull(verifications.usedAt)));
    const kind = row ? kindOf(row.kind) : null;
    if (!row || !kind || row.purpose !== purpose || row.expiresAt <= now) {
      return null;
    }
    await this.database.db
      .update(verifications)
      .set({ usedAt: now })
      .where(eq(verifications.tokenHash, hashed));
    return { kind, value: row.value };
  }

  async anonymizeExpiredGuests(now: number, retentionDays: number) {
    const cutoff = now - retentionDays * 24 * 60 * 60 * 1000;
    const guests = await this.database.db
      .select()
      .from(identities)
      .where(and(eq(identities.guest, true), lt(identities.lastSeenAt, cutoff)));
    for (const guest of guests) {
      const rows = await this.database.db
        .select()
        .from(identifiers)
        .where(eq(identifiers.identityId, guest.id));
      for (const row of rows) {
        if (row.value.startsWith("anon-")) continue;
        await this.database.db
          .update(identifiers)
          .set({ value: "anon-" + guest.id + "-" + row.kind })
          .where(eq(identifiers.id, row.id));
      }
      await this.database.db
        .update(identities)
        .set({ email: null })
        .where(eq(identities.id, guest.id));
    }
    return guests.length;
  }

  private async identityById(id: string) {
    const [row] = await this.database.db
      .select()
      .from(identities)
      .where(eq(identities.id, id));
    const role = row ? roleOf(row.role) : null;
    if (!row || !role) return null;
    return { id: row.id, role, guest: row.guest };
  }
}
