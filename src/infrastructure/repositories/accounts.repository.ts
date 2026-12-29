import type {
  IAccountsRepository,
  NewAccount,
} from "@/src/application/repositories/accounts.repository.interface";
import { DatabaseOperationError } from "@/src/entities/errors/common";
import {
  accountSchema,
  updateAccountSchema,
  type Account,
  type UpdateAccount,
} from "@/src/entities/models/account";

const seededAccounts: Account[] = [
  accountSchema.parse({
    id: "account-noa",
    email: "noa@example.test",
    phone: "",
    displayName: "Noa",
    passwordHash:
      "964a3ce1bf9be8de2ac79344a3acfc43:5ab7b05916ffd7b4c111641b61b727538f33f1eabc67eac17dd7d1a426000602",
    guest: false,
    roles: ["worker"],
    createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
  }),
  accountSchema.parse({
    id: "account-omar",
    email: "omar@example.test",
    phone: "",
    displayName: "Omar",
    passwordHash:
      "964a3ce1bf9be8de2ac79344a3acfc43:5ab7b05916ffd7b4c111641b61b727538f33f1eabc67eac17dd7d1a426000602",
    guest: false,
    roles: ["worker", "administrator"],
    createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
  }),
];

export class AccountsRepository implements IAccountsRepository {
  private readonly accounts = new Map(
    seededAccounts.map((account) => [account.id, accountSchema.parse(account)]),
  );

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

    const account = [...this.accounts.values()].find(
      (entry) => entry.email === email,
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
      if (account.email && existing.email === account.email) {
        throw new DatabaseOperationError("Email is already in use");
      }
      if (account.phone && existing.phone === account.phone) {
        throw new DatabaseOperationError("Phone is already in use");
      }
    }
  }
}
