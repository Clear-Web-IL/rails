export type EnvMap = Record<string, string | undefined>;

export function demoAuthEnabled(env: EnvMap = process.env): boolean {
  if (env.DEMO_AUTH === "1") return true;
  if (env.DEMO_AUTH === "0") return false;
  return env.NODE_ENV !== "production";
}

export function validateRuntimeEnv(env: EnvMap = process.env): void {
  if (env.NEXT_PHASE === "phase-production-build") return;
  if (env.NODE_ENV !== "production") return;
  if (demoAuthEnabled(env)) return;
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required in production.");
  }
}
