import type { Account, UpdateAccount } from "@/src/entities/models/account";

export type NewAccount = Omit<Account, "id">;

export interface IAccountsRepository {
  list(): Promise<Account[]>;
  getById(id: string): Promise<Account | null>;
  getByEmail(email: string): Promise<Account | null>;
  getByPhone(phone: string): Promise<Account | null>;
  create(account: NewAccount): Promise<Account>;
  update(id: string, update: UpdateAccount): Promise<Account | null>;
  updatePasswordHash(
    id: string,
    passwordHash: string | null,
  ): Promise<Account | null>;
  convertToRegistered(
    id: string,
    passwordHash: string,
  ): Promise<Account | null>;
  delete(id: string): Promise<boolean>;
}
