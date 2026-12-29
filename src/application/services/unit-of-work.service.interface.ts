import { ConflictError } from "@/src/entities/errors/common";

/** The commit was rejected because data read by the transaction changed. */
export class TransactionConflictError extends ConflictError {
  constructor() {
    super("Data changed during the operation; try again");
  }
}

export interface IUnitOfWork {
  /**
   * Commits repository writes together, or discards them on failure.
   * A version conflict at commit rejects with TransactionConflictError.
   */
  run<T>(work: () => Promise<T>): Promise<T>;
}
