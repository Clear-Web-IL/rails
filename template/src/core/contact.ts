const WINDOW_MS = 60_000;
const LIMIT = 5;
const hits = new Map<string, number[]>();

export type ContactDelivery = "memory" | "log";

export function contactDeliveryMode(
  value = process.env.CONTACT_DELIVERY,
): ContactDelivery | null {
  if (value === "memory" || value === "log") return value;
  return null;
}

export function contactEnabled() {
  return contactDeliveryMode() !== null;
}

function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export function deliverContact(
  input: { name?: unknown; email?: unknown; message?: unknown },
  key: string,
  now = Date.now(),
) {
  const mode = contactDeliveryMode();
  if (!mode)
    return {
      status: 404 as const,
      error: "Contact delivery is not configured.",
      code: "contact_unconfigured",
    };
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (!name || !email || !message || !validEmail(email)) {
    return {
      status: 400 as const,
      error: "Invalid contact message.",
      code: "invalid_contact",
    };
  }
  const recent = (hits.get(key) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return {
      status: 429 as const,
      error: "Too many contact messages.",
      code: "contact_rate_limited",
    };
  }
  recent.push(now);
  hits.set(key, recent);
  if (mode === "log") {
    console.log(
      JSON.stringify({
        level: "info",
        event: "contact_delivered",
        time: new Date(now).toISOString(),
      }),
    );
  }
  return { status: 202 as const, delivered: true };
}

export function resetContactLimits() {
  hits.clear();
}
