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
import { seededAccounts } from "@/src/infrastructure/seed/catalog.seed";

export class AccountsRepository implements IAccountsRepository {
  constructor(
    private readonly accounts = new Map<string, Account>(),
    seed: readonly Account[] = seededAccounts,
  ) {
    for (const account of seed) {
      this.accounts.set(account.id, accountSchema.parse(account));
    }
  }

  async list(): Promise<Account[]> {
    return [...this.accounts.values()]
      .map((account) => accountSchema.parse(account))
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  async getById(id: string): Promise<Account | null> {
    const account = this.accounts.get(id);
    return account ? accountSchema.parse(account) : null;
  }

  async getByEmail(email: string): Promise<Account | null> {
    if (!email) {
      return null;
    }

    const normalized = normalizeEmail(email);
    const account = [...this.accounts.values()].find(
      (entry) => entry.email === normalized,
    );
    return account ? accountSchema.parse(account) : null;
  }

  async getByPhone(phone: string): Promise<Account | null> {
    if (!phone) {
      return null;
    }

    const account = [...this.accounts.values()].find(
      (entry) => entry.phone === phone,
    );
    return account ? accountSchema.parse(account) : null;
  }

  async create(account: NewAccount): Promise<Account> {
    const created = accountSchema.parse({
      ...account,
      id: crypto.randomUUID(),
    });
    this.assertUniqueIdentifiers(created);
    this.accounts.set(created.id, created);
    return accountSchema.parse(created);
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
    return accountSchema.parse(updated);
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
    return accountSchema.parse(updated);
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
    return accountSchema.parse(updated);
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
