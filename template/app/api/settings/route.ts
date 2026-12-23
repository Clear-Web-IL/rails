import { getInjection } from "../../../src/composition/container";
import { bearerToken } from "../bearer";
import { errorResponse } from "../errors";

export async function GET() {
  try {
    return Response.json(await getInjection("readSettings")());
  } catch (error) {
    return errorResponse(error, "Invalid settings query");
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const settings = await getInjection("updateSettings")(principal, body ?? {});
    return Response.json(settings);
  } catch (error) {
    return errorResponse(error, "Invalid settings update");
  }
}
