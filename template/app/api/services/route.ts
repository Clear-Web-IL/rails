import { getInjection } from "@/src/composition/container";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";

export async function GET() {
  try {
    return Response.json(await getInjection("listServicesController")());
  } catch (error) {
    return errorResponse(error, "Invalid catalog query");
  }
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const service = await getInjection("createServiceController")(
      principal,
      body,
    );
    return Response.json(service, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Invalid service", "Service in use");
  }
}
