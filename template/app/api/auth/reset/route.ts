import { getInjection } from "@/src/composition/container";
import { errorResponse } from "@/api/errors";
import { log } from "@/src/core/log";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    await getInjection("resetPasswordController")(body);
    log("info", "password_reset");
    return Response.json({ ok: true });
  } catch (error) {
    return errorResponse(error, "Invalid account");
  }
}
