import type { Session } from "@/src/entities/models/session";

export type NewSession = Omit<Session, "id">;

export interface ISessionsRepository {
  getById(id: string): Promise<Session | null>;
  listByAccountId(accountId: string): Promise<Session[]>;
  create(session: NewSession): Promise<Session>;
  delete(id: string): Promise<boolean>;
  deleteByAccountId(accountId: string): Promise<number>;
}
