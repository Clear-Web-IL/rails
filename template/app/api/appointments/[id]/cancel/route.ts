import { getInjection } from "../../../../../src/composition/container";
import { bearerToken } from "../../../bearer";
import { errorResponse } from "../../../errors";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const appointment = await getInjection("cancelController")(principal, id);
    return Response.json(appointment);
  } catch (error) {
    return errorResponse(
      error,
      "Invalid cancellation",
      "Cancellation rejected",
    );
  }
}
