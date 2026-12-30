import type {
  IAccountsRepository,
  NewAccount,
} from "@/src/application/repositories/accounts.repository.interface";
import { DatabaseOperationError } from "@/src/entities/errors/common";
import {
  accountSchema,
  normalizeEmail,
  updateAccountSchema,
  type Account,
  type UpdateAccount,
} from "@/src/entities/models/account";

export class AccountsRepositoryMock implements IAccountsRepository {
  private readonly accounts: Map<string, Account>;

  constructor(accounts: Account[] = []) {
    this.accounts = new Map(
      accounts.map((account) => [account.id, accountSchema.parse(account)]),
    );
  }

  async list(): Promise<Account[]> {
    return [...this.accounts.values()].sort((a, b) => a.id.localeCompare(b.id));
  }

  async getById(id: string): Promise<Account | null> {
    return this.accounts.get(id) ?? null;
  }

  async getByEmail(email: string): Promise<Account | null> {
    if (!email) {
      return null;
    }

    return (
      [...this.accounts.values()].find(
        (account) => account.email === normalizeEmail(email),
      ) ??
      null
    );
  }

  async getByPhone(phone: string): Promise<Account | null> {
    if (!phone) {
      return null;
    }

    return (
      [...this.accounts.values()].find((account) => account.phone === phone) ??
      null
    );
  }

  async create(account: NewAccount): Promise<Account> {
    const created = accountSchema.parse({
      ...account,
      id: crypto.randomUUID(),
    });
    this.assertUniqueIdentifiers(created);
    this.accounts.set(created.id, created);
    return created;
  }

  async update(id: string, update: UpdateAccount): Promise<Account | null> {
    const current = this.accounts.get(id);
    if (!current) {
      return null;
    }

    const updated = accountSchema.parse({
      ...current,
      ...updateAccountSchema.parse(update),
    });
    this.assertUniqueIdentifiers(updated);
    this.accounts.set(id, updated);
    return updated;
  }

  async updatePasswordHash(
    id: string,
    passwordHash: string | null,
  ): Promise<Account | null> {
    const current = this.accounts.get(id);
    if (!current) {
      return null;
    }

    const updated = accountSchema.parse({
      ...current,
      passwordHash,
    });
    this.accounts.set(id, updated);
    return updated;
  }

  async convertToRegistered(
    id: string,
    passwordHash: string,
  ): Promise<Account | null> {
    const current = this.accounts.get(id);
    if (!current) {
      return null;
    }
    if (!current.guest) {
      throw new DatabaseOperationError("Only guests can convert an account");
    }

    const updated = accountSchema.parse({
      ...current,
      guest: false,
      passwordHash,
    });
    this.accounts.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.accounts.delete(id);
  }

  private assertUniqueIdentifiers(account: Account): void {
    for (const existing of this.accounts.values()) {
      if (existing.id === account.id) {
        continue;
      }
      if (account.email && existing.email === normalizeEmail(account.email)) {
        throw new DatabaseOperationError("Email is already in use");
      }
      if (account.phone && existing.phone === account.phone) {
        throw new DatabaseOperationError("Phone is already in use");
      }
    }
  }
}
