import { NextResponse, type NextRequest } from "next/server";

import { readJson, requireSameOrigin, routeError } from "@/app/api/_lib/http";
import { sessionCookieName, sessionCookieOptions } from "@/app/api/_lib/session";
import { getInjection } from "@/di/container";

export async function POST(request: NextRequest) {
  try {
    requireSameOrigin(request);
    const input = await readJson(request);
    const { principal, sessionId, expiresAt } = await getInjection("ISignInController")(input);
    const response = NextResponse.json({ principal }, {
      headers: { "Cache-Control": "no-store" },
    });
    response.cookies.set(sessionCookieName, sessionId, {
      ...sessionCookieOptions(request),
      expires: new Date(expiresAt),
    });
    return response;
  } catch (error) {
    return routeError(error);
  }
}
