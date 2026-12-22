import { getInjection } from "../../../../src/composition/container";
import { bearerToken } from "../../bearer";
import { errorResponse } from "../../errors";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const service = await getInjection("updateServiceController")(
      principal,
      id,
      body,
    );
    return Response.json(service);
  } catch (error) {
    return errorResponse(error, "Invalid service update");
  }
}
