import { getInjection } from "../../../../src/composition/container";
import { bearerToken } from "../../bearer";
import { errorResponse } from "../../errors";

export async function GET(request: Request) {
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const profile = await getInjection("getOwnProfileController")(principal);
    return Response.json(profile);
  } catch (error) {
    return errorResponse(error, "Invalid customer profile");
  }
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const profile = await getInjection("updateProfileController")(
      principal,
      principal.id,
      body,
    );
    return Response.json(profile);
  } catch (error) {
    return errorResponse(error, "Invalid customer profile");
  }
}
