import { getInjection } from "@/src/composition/container";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const added = await getInjection("addIdentifierController")(
      principal,
      body,
    );
    return Response.json(added, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Invalid account");
  }
}
