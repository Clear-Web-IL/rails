const SECRET_KEYS = new Set([
  "password",
  "token",
  "authorization",
  "recoveryToken",
  "passwordHash",
  "secret",
]);

export function redact(
  fields: Record<string, unknown>,
): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    next[key] = SECRET_KEYS.has(key) ? "[redacted]" : value;
  }
  return next;
}

export function log(
  level: "info" | "warn" | "error",
  event: string,
  fields: Record<string, unknown> = {},
) {
  const line = JSON.stringify({
    level,
    event,
    time: new Date().toISOString(),
    ...redact(fields),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
