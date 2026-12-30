import { AsyncLocalStorage } from "node:async_hooks";

import {
  TransactionConflictError,
  type IUnitOfWork,
} from "@/src/application/services/unit-of-work.service.interface";

type Participant = {
  isCurrent(): boolean;
  commit(): void;
};

type Transaction = { participants: Participant[]; open: boolean };

export function createInMemoryTransactionContext() {
  return new AsyncLocalStorage<Transaction>();
}

export class InMemoryUnitOfWork implements IUnitOfWork {
  constructor(private readonly scope = createInMemoryTransactionContext()) {}

  async run<T>(work: () => Promise<T>): Promise<T> {
    if (this.scope.getStore()?.open) {
      return work();
    }

    const transaction: Transaction = { participants: [], open: true };
    try {
      const result = await this.scope.run(transaction, work);
      if (!transaction.participants.every((entry) => entry.isCurrent())) {
        throw new TransactionConflictError();
      }
      for (const entry of transaction.participants) {
        entry.commit();
      }
      return result;
    } finally {
      transaction.open = false;
    }
  }

  table<T>(): Map<string, T> {
    let rows = new Map<string, T>();
    let version = 0;
    const scope = this.scope;
    const snapshots = new WeakMap<
      Transaction,
      { rows: Map<string, T>; dirty: boolean }
    >();

    function access(write = false): Map<string, T> {
      const transaction = scope.getStore();
      if (!transaction) {
        if (write) version += 1;
        return rows;
      }
      if (!transaction.open) {
        throw new Error("Cannot access a completed transaction");
      }

      let snapshot = snapshots.get(transaction);
      if (!snapshot) {
        const recordedVersion = version;
        const staged = { rows: new Map(rows), dirty: false };
        snapshots.set(transaction, staged);
        transaction.participants.push({
          isCurrent: () => version === recordedVersion,
          commit: () => {
            if (staged.dirty) {
              rows = staged.rows;
              version += 1;
            }
          },
        });
        snapshot = staged;
      }
      if (write) snapshot.dirty = true;
      return snapshot.rows;
    }

    return new (class extends Map<string, T> {
      override get size() {
        return access().size;
      }
      override get(key: string) {
        return access().get(key);
      }
      override has(key: string) {
        return access().has(key);
      }
      override set(key: string, value: T) {
        access(true).set(key, value);
        return this;
      }
      override delete(key: string) {
        return access(true).delete(key);
      }
      override clear() {
        access(true).clear();
      }
      override entries() {
        return access().entries();
      }
      override keys() {
        return access().keys();
      }
      override values() {
        return access().values();
      }
      override [Symbol.iterator]() {
        return this.entries();
      }
      override forEach(
        callback: (value: T, key: string, map: Map<string, T>) => void,
        thisArg?: unknown,
      ) {
        access().forEach((value, key) => callback.call(thisArg, value, key, this));
      }
    })();
  }
}
