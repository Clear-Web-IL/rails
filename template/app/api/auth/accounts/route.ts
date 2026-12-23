import { getInjection } from "@/src/composition/container";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";
import { log } from "@/src/core/log";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const created = await getInjection("createAccountController")(
      principal,
      body,
    );
    log("info", "account_created", { id: created.id, role: created.role });
    return Response.json(created, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Invalid account");
  }
}
