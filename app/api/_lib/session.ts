import type { NextRequest } from "next/server";

import { getInjection } from "@/di/container";

export const sessionCookieName = "rails_session";

export function readSessionId(request: NextRequest): string | undefined {
  return request.cookies.get(sessionCookieName)?.value;
}

export function sessionCookieOptions(request: NextRequest) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: request.nextUrl.protocol === "https:" || process.env.NODE_ENV === "production",
    path: "/",
  };
}

export function requirePrincipal(request: NextRequest) {
  return getInjection("IGetPrincipalController")(readSessionId(request));
}
