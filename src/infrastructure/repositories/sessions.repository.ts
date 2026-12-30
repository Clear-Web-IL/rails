import type {
  ISessionsRepository,
  NewSession,
} from "@/src/application/repositories/sessions.repository.interface";
import {
  sessionSchema,
  type Session,
} from "@/src/entities/models/session";

export class SessionsRepository implements ISessionsRepository {
  constructor(private readonly sessions = new Map<string, Session>()) {}

  async getById(id: string): Promise<Session | null> {
    const session = this.sessions.get(id);
    return session ? sessionSchema.parse(session) : null;
  }

  async listByAccountId(accountId: string): Promise<Session[]> {
    return [...this.sessions.values()]
      .map((session) => sessionSchema.parse(session))
      .filter((session) => session.accountId === accountId)
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async create(session: NewSession): Promise<Session> {
    const created = sessionSchema.parse({
      ...session,
      id: crypto.randomUUID(),
    });
    this.sessions.set(created.id, created);
    return { ...created };
  }

  async delete(id: string): Promise<boolean> {
    return this.sessions.delete(id);
  }

  async deleteByAccountId(accountId: string): Promise<number> {
    let deleted = 0;
    for (const session of this.sessions.values()) {
      if (session.accountId === accountId) {
        this.sessions.delete(session.id);
        deleted += 1;
      }
    }
    return deleted;
  }
}
