import type { NextRequest } from "next/server";

import { getInjection } from "@/di/container";
import { routeError } from "@/app/api/_lib/http";
import { requirePrincipal } from "@/app/api/_lib/session";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const principal = await requirePrincipal(request);
    const { id } = await params;
    const confirmation = await getInjection("IGetAppointmentController")(
      principal,
      id,
    );
    return Response.json(confirmation, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return routeError(error);
  }
}
