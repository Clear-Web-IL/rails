import { NextResponse, type NextRequest } from "next/server";

import { requireSameOrigin, routeError } from "@/app/api/_lib/http";
import { readSessionId, sessionCookieName, sessionCookieOptions } from "@/app/api/_lib/session";
import { getInjection } from "@/di/container";

export async function POST(request: NextRequest) {
  try {
    requireSameOrigin(request);
    await getInjection("ISignOutController")(readSessionId(request));
    const response = new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
    response.cookies.set(sessionCookieName, "", {
      ...sessionCookieOptions(request),
      expires: new Date(0),
      maxAge: 0,
    });
    return response;
  } catch (error) {
    return routeError(error);
  }
}
