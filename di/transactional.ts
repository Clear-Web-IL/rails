import {
  TransactionConflictError,
  type IUnitOfWork,
} from "@/src/application/services/unit-of-work.service.interface";

const maxVersionConflictRetries = 2;

export function transactional<Deps extends unknown[], Args extends unknown[], Result>(
  factory: (...dependencies: Deps) => (...args: Args) => Promise<Result>,
  { retryOnVersionConflict = false }: { retryOnVersionConflict?: boolean } = {},
) {
  return (unitOfWork: IUnitOfWork, ...dependencies: Deps) => {
    const execute = factory(...dependencies);
    const run = (...args: Args) => unitOfWork.run(() => execute(...args));
    if (!retryOnVersionConflict) return run;

    return async (...args: Args) => {
      for (let retries = 0; ; retries += 1) {
        try {
          return await run(...args);
        } catch (error) {
          if (
            !(error instanceof TransactionConflictError) ||
            retries >= maxVersionConflictRetries
          ) {
            throw error;
          }
        }
      }
    };
  };
}
