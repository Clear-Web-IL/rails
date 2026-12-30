import { getInjection } from "@/src/composition/container";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";

export async function GET() {
  try {
    return Response.json(await getInjection("listWorkersController")());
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
    const worker = await getInjection("createWorkerController")(
      principal,
      body,
    );
    return Response.json(worker, { status: 201 });
  } catch (error) {
    return errorResponse(error, "Invalid worker", "Worker in use");
  }
}
