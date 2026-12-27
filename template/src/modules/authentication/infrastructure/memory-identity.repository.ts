import { randomBytes, randomUUID } from "node:crypto";
import { AccountExists } from "@/src/core/errors";
import type {
  AccountRecord,
  IdentifierRecord,
  IdentityRepository,
} from "@/src/modules/authentication/application/repositories/identity.repository.interface";
import type {
  IdentifierKind,
  OtpPurpose,
} from "@/src/modules/authentication/entities/account";
import { OTP_MAX_ATTEMPTS } from "@/src/modules/authentication/entities/account";
import type { Identity, Role } from "@/src/modules/authentication/entities/principal";
import { seededIdentities } from "@/src/modules/authentication/infrastructure/seed";
import {
  hashPassword,
  hashPasswordSync,
  verifyPassword,
} from "@/src/modules/authentication/infrastructure/password";
import { hashToken } from "@/src/modules/authentication/infrastructure/token";

type MemoryAccount = {
  id: string;
  role: Role;
  email: string | null;
  passwordHash: string | null;
  guest: boolean;
  lastSeenAt: number | null;
};

type MemoryIdentifier = {
  identityId: string;
  kind: IdentifierKind;
  value: string;
  verifiedAt: number | null;
};

export class MemoryIdentity implements IdentityRepository {
  private readonly clock: () => number;
  private readonly accounts = new Map<string, MemoryAccount>();
  private readonly emails = new Map<string, string>();
  private readonly identifiers = new Map<string, MemoryIdentifier>();
  private readonly sessions = new Map<
    string,
    { identityId: string; expiresAt: number }
  >();
  private readonly recoveries = new Map<
    string,
    { identityId: string; expiresAt: number; used: boolean }
  >();
  private readonly otps = new Map<
    string,
    {
      codeHash: string;
      expiresAt: number;
      attempts: number;
      consumed: boolean;
    }
  >();
  private readonly verifications = new Map<
    string,
    {
      kind: IdentifierKind;
      value: string;
      purpose: OtpPurpose;
      expiresAt: number;
      used: boolean;
    }
  >();

  constructor(options: { clock?: () => number } = {}) {
    this.clock = options.clock ?? Date.now;
    for (const entry of seededIdentities) {
      this.accounts.set(entry.identity.id, {
        id: entry.identity.id,
        role: entry.identity.role,
        email: entry.email,
        passwordHash: hashPasswordSync(entry.password),
        guest: false,
        lastSeenAt: null,
      });
      this.emails.set(entry.email, entry.identity.id);
      this.identifiers.set("email:" + entry.email, {
        identityId: entry.identity.id,
        kind: "email",
        value: entry.email,
        verifiedAt: 0,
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
      return account ? identityOf(account) : null;
    }
    return null;
  }

  async findByEmail(email: string) {
    const id = this.emails.get(email);
    const account = id ? this.accounts.get(id) : undefined;
    return account ? recordOf(account) : null;
  }

  async findByIdentifier(kind: IdentifierKind, value: string) {
    const stored = this.identifiers.get(keyOf(kind, value));
    if (!stored) return null;
    const account = this.accounts.get(stored.identityId);
    if (!account) return null;
    return {
      identityId: stored.identityId,
      kind: stored.kind,
      value: stored.value,
      verifiedAt: stored.verifiedAt,
      guest: account.guest,
    } satisfies IdentifierRecord;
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
    if (this.identifiers.has(keyOf(account.kind, account.value))) {
      throw new AccountExists();
    }
    const stored: MemoryAccount = {
      id: randomUUID(),
      role: account.role ?? "customer",
      email: account.kind === "email" ? account.value : null,
      passwordHash: await hashPassword(account.password),
      guest: false,
      lastSeenAt: this.clock(),
    };
    this.accounts.set(stored.id, stored);
    if (stored.email) this.emails.set(stored.email, stored.id);
    this.identifiers.set(keyOf(account.kind, account.value), {
      identityId: stored.id,
      kind: account.kind,
      value: account.value,
      verifiedAt: this.clock(),
    });
    return identityOf(stored);
  }

  async createGuest(kind: IdentifierKind, value: string) {
    const existing = await this.findByIdentifier(kind, value);
    if (existing) {
      const account = this.accounts.get(existing.identityId);
      if (!account?.guest) throw new AccountExists();
      account.lastSeenAt = this.clock();
      return identityOf(account);
    }
    const stored: MemoryAccount = {
      id: randomUUID(),
      role: "customer",
      email: kind === "email" ? value : null,
      passwordHash: null,
      guest: true,
      lastSeenAt: this.clock(),
    };
    this.accounts.set(stored.id, stored);
    this.identifiers.set(keyOf(kind, value), {
      identityId: stored.id,
      kind,
      value,
      verifiedAt: this.clock(),
    });
    return identityOf(stored);
  }

  async addIdentifier(
    identityId: string,
    kind: IdentifierKind,
    value: string,
    verifiedAt: number,
  ) {
    if (this.identifiers.has(keyOf(kind, value))) throw new AccountExists();
    const account = this.accounts.get(identityId);
    if (!account || account.guest) throw new AccountExists();
    this.identifiers.set(keyOf(kind, value), {
      identityId,
      kind,
      value,
      verifiedAt,
    });
    if (kind === "email" && !account.email) {
      account.email = value;
      this.emails.set(value, identityId);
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
    const account = found ? this.accounts.get(found.identityId) : undefined;
    if (!account?.passwordHash || account.guest) return null;
    if (!(await verifyPassword(password, account.passwordHash))) return null;
    return identityOf(account);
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

  async deleteAccount(id: string) {
    const account = this.accounts.get(id);
    if (!account || account.role !== "customer") return false;
    await this.deleteSessionsFor(id);
    for (const [hash, recovery] of this.recoveries) {
      if (recovery.identityId === id) this.recoveries.delete(hash);
    }
    for (const [key, identifier] of this.identifiers) {
      if (identifier.identityId === id) this.identifiers.delete(key);
    }
    if (account.email) this.emails.delete(account.email);
    this.accounts.delete(id);
    return true;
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

  async saveOtp(challenge: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    code: string;
    expiresAt: number;
  }) {
    this.otps.set(otpKey(challenge), {
      codeHash: hashToken(challenge.code),
      expiresAt: challenge.expiresAt,
      attempts: 0,
      consumed: false,
    });
  }

  async consumeOtp(challenge: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    code: string;
    now: number;
  }) {
    const stored = this.otps.get(otpKey(challenge));
    if (!stored || stored.consumed || stored.expiresAt <= challenge.now) {
      return false;
    }
    stored.attempts += 1;
    if (stored.attempts > OTP_MAX_ATTEMPTS) return false;
    if (stored.codeHash !== hashToken(challenge.code)) return false;
    stored.consumed = true;
    return true;
  }

  async createVerification(input: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    expiresAt: number;
  }) {
    const token = randomBytes(32).toString("hex");
    this.verifications.set(hashToken(token), { ...input, used: false });
    return token;
  }

  async consumeVerification(token: string, purpose: OtpPurpose, now: number) {
    const stored = this.verifications.get(hashToken(token));
    if (
      !stored ||
      stored.used ||
      stored.purpose !== purpose ||
      stored.expiresAt <= now
    ) {
      return null;
    }
    stored.used = true;
    return { kind: stored.kind, value: stored.value };
  }

  async anonymizeExpiredGuests(now: number, retentionDays: number) {
    const cutoff = now - retentionDays * 24 * 60 * 60 * 1000;
    let count = 0;
    for (const account of this.accounts.values()) {
      if (!account.guest) continue;
      if ((account.lastSeenAt ?? 0) > cutoff) continue;
      for (const [key, identifier] of [...this.identifiers.entries()]) {
        if (identifier.identityId !== account.id) continue;
        if (identifier.value.startsWith("anon-")) continue;
        this.identifiers.delete(key);
        this.identifiers.set(
          keyOf(identifier.kind, "anon-" + account.id + "-" + identifier.kind),
          {
            identityId: account.id,
            kind: identifier.kind,
            value: "anon-" + account.id + "-" + identifier.kind,
            verifiedAt: identifier.verifiedAt,
          },
        );
      }
      account.email = null;
      count += 1;
    }
    return count;
  }
}

function identityOf(account: MemoryAccount): Identity {
  return { id: account.id, role: account.role, guest: account.guest };
}

function recordOf(account: MemoryAccount): AccountRecord {
  return {
    id: account.id,
    role: account.role,
    email: account.email,
    guest: account.guest,
  };
}

function keyOf(kind: IdentifierKind, value: string) {
  return kind + ":" + value;
}

function otpKey(challenge: {
  kind: IdentifierKind;
  value: string;
  purpose: OtpPurpose;
}) {
  return challenge.purpose + ":" + challenge.kind + ":" + challenge.value;
}

export type { AccountRecord };
