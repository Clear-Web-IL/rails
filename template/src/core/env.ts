export type EnvMap = Record<string, string | undefined>;

export function validateRuntimeEnv(env: EnvMap = process.env): void {
  if (env.NEXT_PHASE === "phase-production-build") return;
  if (env.NODE_ENV !== "production") return;
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required in production.");
  }
}
