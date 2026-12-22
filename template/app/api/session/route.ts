import { getInjection } from "../../../src/composition/container";
import { bearerToken } from "../bearer";
import { errorResponse } from "../errors";

export async function GET(request: Request) {
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    return Response.json(principal);
  } catch (error) {
    return errorResponse(error, "Invalid session");
  }
}
