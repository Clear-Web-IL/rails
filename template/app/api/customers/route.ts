import { getInjection } from "../../../src/composition/container";
import { bearerToken } from "../bearer";
import { errorResponse } from "../errors";

export async function GET(request: Request) {
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const profiles = await getInjection("listProfilesController")(principal);
    return Response.json(profiles);
  } catch (error) {
    return errorResponse(error, "Invalid customer query");
  }
}
