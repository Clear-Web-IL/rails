import { getInjection } from "@/src/composition/container";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const worker = await getInjection("deleteWorkerController")(
      principal,
      id,
    );
    return Response.json(worker);
  } catch (error) {
    return errorResponse(error, "Invalid worker", "Worker in use");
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
    const worker = await getInjection("updateWorkerController")(
      principal,
      id,
      body,
    );
    return Response.json(worker);
  } catch (error) {
    return errorResponse(error, "Invalid worker update");
  }
}
