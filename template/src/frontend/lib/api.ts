const TOKEN_KEY = "rails.token";
const TIMEOUT_MS = 15_000;

export function readToken() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function writeToken(token: string | null) {
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
  else sessionStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  code: string;
  field?: string;
  constructor(status: number, message: string, code = "unexpected", field?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

export async function api<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const token = options.token === undefined ? readToken() : options.token;
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", "Bearer " + token);
  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(path, {
      ...options,
      headers,
      signal: options.signal ?? controller.signal,
    });
  } catch (caught) {
    if (caught instanceof DOMException && caught.name === "AbortError") {
      throw new ApiError(0, "Request timed out", "timeout");
    }
    throw new ApiError(0, "Network unavailable", "network");
  } finally {
    clearTimeout(timer);
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      payload && typeof payload.error === "string"
        ? payload.error
        : "Request failed";
    const code =
      payload && typeof payload.code === "string"
        ? payload.code
        : response.status === 503
          ? "unavailable"
          : "unexpected";
    const field =
      payload && typeof payload.field === "string" ? payload.field : undefined;
    throw new ApiError(response.status, message, code, field);
  }
  if (payload === null) {
    throw new ApiError(response.status, "Request failed", "malformed");
  }
  return payload as T;
}
