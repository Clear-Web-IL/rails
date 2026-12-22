import { getInjection } from "../../../../src/composition/container";
import { bearerToken } from "../../bearer";
import { errorResponse } from "../../errors";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const appointment = await getInjection("getAppointmentController")(
      principal,
      id,
    );
    return Response.json(appointment);
  } catch (error) {
    return errorResponse(error, "Invalid appointment");
  }
}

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
    const appointment = await getInjection("rescheduleController")(
      principal,
      id,
      body,
    );
    return Response.json(appointment);
  } catch (error) {
    return errorResponse(error, "Invalid reschedule", "Reschedule rejected");
  }
}
