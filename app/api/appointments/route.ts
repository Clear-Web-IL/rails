import type { NextRequest } from "next/server";

import { getInjection } from "@/di/container";
import { readJson, requireSameOrigin, routeError } from "@/app/api/_lib/http";
import { requirePrincipal } from "@/app/api/_lib/session";

export async function POST(request: NextRequest) {
  try {
    requireSameOrigin(request);
    const principal = await requirePrincipal(request);
    const input = await readJson(request);
    const confirmation = await getInjection("ICreateAppointmentController")(
      principal,
      input,
    );
    return Response.json(confirmation, {
      status: 201,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return routeError(error);
  }
}
