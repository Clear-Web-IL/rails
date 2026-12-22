import { getInjection } from "../../../../../src/composition/container";
import { bearerToken } from "../../../bearer";
import { errorResponse } from "../../../errors";

export async function GET(
  request: Request,
  context: { params: Promise<{ workerId: string }> },
) {
  const { workerId } = await context.params;
  const query = {
    workerId,
    ...Object.fromEntries(new URL(request.url).searchParams),
  };
  try {
    const principal = await getInjection("identifyController")(
      bearerToken(request),
    );
    const schedule = await getInjection("listScheduleController")(
      principal,
      query,
    );
    return Response.json(schedule);
  } catch (error) {
    return errorResponse(error, "Invalid schedule query");
  }
}
