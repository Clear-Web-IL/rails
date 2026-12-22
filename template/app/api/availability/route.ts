import { getInjection } from "../../../src/composition/container";
import { errorResponse } from "../errors";

export async function GET(request: Request) {
  const query = Object.fromEntries(new URL(request.url).searchParams);
  try {
    const availability = await getInjection("availabilityController")(query);
    return Response.json(availability);
  } catch (error) {
    return errorResponse(error, "Invalid availability query");
  }
}
