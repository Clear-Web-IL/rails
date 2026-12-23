import { getInjection } from "@/src/composition/container";
import { errorResponse } from "@/api/errors";
import { log } from "@/src/core/log";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const created = await getInjection("registerAccountController")(body);
    const principal = await getInjection("identifyController")(created.token);
    log("info", "account_registered", { id: principal.id, role: principal.role });
    return Response.json({ token: created.token, principal }, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Invalid account");
  }
}
