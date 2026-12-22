import { getInjection } from "../../../src/composition/container";
import { bearerToken } from "../bearer";
import { errorResponse } from "../errors";

export async function GET(request: Request) {
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const appointments = await getInjection("listAppointmentsController")(
      principal,
    );
    return Response.json(appointments);
  } catch (error) {
    return errorResponse(error, "Invalid appointment query");
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const appointment = await getInjection("controller")(principal, body);
    return Response.json(appointment, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Invalid booking");
  }
}
