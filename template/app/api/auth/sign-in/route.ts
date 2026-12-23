import { getInjection } from "@/src/composition/container";
import { errorResponse } from "@/api/errors";
import { Unauthenticated } from "@/src/core/errors";
import { log } from "@/src/core/log";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const created = await getInjection("signInController")(body);
    const principal = await getInjection("identifyController")(created.token);
    log("info", "signed_in", { id: principal.id, role: principal.role });
    return Response.json({ token: created.token, principal });
  } catch (error) {
    if (error instanceof Unauthenticated) {
      log("warn", "sign_in_rejected");
    }
    return errorResponse(error, "Invalid account");
  }
}
