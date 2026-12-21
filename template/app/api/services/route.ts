import { getInjection } from "../../../di/container";
import { errorResponse } from "../errors";

export async function GET() {
  try {
    return Response.json(await getInjection("listServicesController")());
  } catch (error) {
    return errorResponse(error, "Invalid catalog query");
  }
}
