import type { Identity, Role } from "@/src/modules/authentication/entities/principal";
import type {
  IdentifierKind,
  OtpPurpose,
} from "@/src/modules/authentication/entities/account";

export type AccountRecord = Readonly<{
  id: string;
  role: Role;
  email: string | null;
  guest?: boolean;
}>;

export type IdentifierRecord = Readonly<{
  identityId: string;
  kind: IdentifierKind;
  value: string;
  verifiedAt: number | null;
  guest: boolean;
}>;

export interface IdentityRepository {
  findByToken(token: string): Promise<Identity | null>;
  findByEmail(email: string): Promise<AccountRecord | null>;
  findByIdentifier(
    kind: IdentifierKind,
    value: string,
  ): Promise<IdentifierRecord | null>;
  createAccount(account: {
    role: Role;
    email: string;
    password: string;
  }): Promise<Identity>;
  createRegisteredAccount(account: {
    kind: IdentifierKind;
    value: string;
    password: string;
  }): Promise<Identity>;
  createGuest(kind: IdentifierKind, value: string): Promise<Identity>;
  addIdentifier(
    identityId: string,
    kind: IdentifierKind,
    value: string,
    verifiedAt: number,
  ): Promise<void>;
  authenticate(email: string, password: string): Promise<Identity | null>;
  authenticateIdentifier(
    kind: IdentifierKind,
    value: string,
    password: string,
  ): Promise<Identity | null>;
  createSession(identityId: string, expiresAt: number): Promise<string>;
  deleteSession(token: string): Promise<void>;
  deleteSessionsFor(identityId: string): Promise<void>;
  deleteAccount(id: string): Promise<boolean>;
  createRecovery(identityId: string, expiresAt: number): Promise<string>;
  consumeRecovery(token: string, now: number): Promise<string | null>;
  updatePassword(id: string, password: string): Promise<void>;
  saveOtp(challenge: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    code: string;
    expiresAt: number;
  }): Promise<void>;
  consumeOtp(challenge: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    code: string;
    now: number;
  }): Promise<boolean>;
  createVerification(input: {
    kind: IdentifierKind;
    value: string;
    purpose: OtpPurpose;
    expiresAt: number;
  }): Promise<string>;
  consumeVerification(
    token: string,
    purpose: OtpPurpose,
    now: number,
  ): Promise<{ kind: IdentifierKind; value: string } | null>;
  anonymizeExpiredGuests(now: number, retentionDays: number): Promise<number>;
}
