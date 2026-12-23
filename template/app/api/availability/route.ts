import { getInjection } from "@/src/composition/container";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";

export async function GET(request: Request) {
  const query = Object.fromEntries(new URL(request.url).searchParams);
  try {
    const token = bearerToken(request);
    const principal = token
      ? await getInjection("identifyController")(token)
      : null;
    const availability = await getInjection("availabilityController")(
      query,
      principal,
    );
    return Response.json(availability);
  } catch (error) {
    return errorResponse(error, "Invalid availability query");
  }
}
