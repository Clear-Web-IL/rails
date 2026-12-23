import type { Identity, Role } from "@/src/modules/authentication/entities/principal";

export type AccountRecord = Readonly<{
  id: string;
  role: Role;
  email: string | null;
}>;

export interface IdentityRepository {
  findByToken(token: string): Promise<Identity | null>;
  findByEmail(email: string): Promise<AccountRecord | null>;
  createAccount(account: {
    role: Role;
    email: string;
    password: string;
  }): Promise<Identity>;
  authenticate(email: string, password: string): Promise<Identity | null>;
  createSession(identityId: string, expiresAt: number): Promise<string>;
  deleteSession(token: string): Promise<void>;
  deleteSessionsFor(identityId: string): Promise<void>;
  createRecovery(identityId: string, expiresAt: number): Promise<string>;
  consumeRecovery(token: string, now: number): Promise<string | null>;
  updatePassword(id: string, password: string): Promise<void>;
}
