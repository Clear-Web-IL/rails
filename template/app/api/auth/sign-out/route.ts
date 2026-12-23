import { getInjection } from "@/src/composition/container";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";

export async function POST(request: Request) {
  try {
    await getInjection("signOutController")(bearerToken(request));
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error, "Invalid session");
  }
}
