import {
  AuthenticationError,
  AuthorizationError,
  BookingRuleError,
  ConflictError,
  InputParseError,
  NotFoundError,
} from "@/src/entities/errors/common";

export async function readJson(request: Request): Promise<unknown> {
  const mediaType = request.headers.get("content-type")?.split(";")[0].trim();
  if (mediaType?.toLowerCase() !== "application/json") {
    throw new InputParseError("Expected a JSON body");
  }
  try {
    return await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new InputParseError("Invalid JSON body", { cause: error });
    }
    throw error;
  }
}

export function requireSameOrigin(request: Request): void {
  const origin = request.headers.get("origin");
  if (!origin) return;

  const url = new URL(request.url);
  // Next.js can rewrite the request URL's host (for example 127.0.0.1 to localhost).
  const host = request.headers.get("host") ?? url.host;
  if (origin !== `${url.protocol}//${host}`) {
    throw new AuthorizationError("Request origin is not allowed");
  }
}

export function routeError(error: unknown): Response {
  const status =
    error instanceof InputParseError ? 400 :
    error instanceof AuthenticationError ? 401 :
    error instanceof AuthorizationError ? 403 :
    error instanceof NotFoundError ? 404 :
    error instanceof ConflictError ? 409 :
    error instanceof BookingRuleError ? 422 :
    500;

  return Response.json(
    { error: status !== 500 && error instanceof Error ? error.message : "Unexpected error" },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
