import { getInjection } from "@/src/composition/container";
import { errorResponse } from "@/api/errors";
import { log } from "@/src/core/log";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const recovered = await getInjection("recoverAccountController")(body);
    log("info", "recovery_requested");
    const payload: { message: string; recoveryToken?: string } = {
      message: recovered.message,
    };
    if (process.env.NODE_ENV !== "production" && recovered.token) {
      payload.recoveryToken = recovered.token;
    }
    return Response.json(payload);
  } catch (error) {
    return errorResponse(error, "Invalid account");
  }
}
