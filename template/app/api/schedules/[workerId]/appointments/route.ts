import { getInjection } from "@/src/composition/container";
import { ownerDisplayName } from "@/src/composition/owner-names";
import { bearerToken } from "@/api/bearer";
import { errorResponse } from "@/api/errors";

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
    return Response.json({
      appointments: await Promise.all(
        schedule.appointments.map(async (appointment) => ({
          ...appointment,
          ownerName: await ownerDisplayName(appointment.ownerId),
        })),
      ),
    });
  } catch (error) {
    return errorResponse(error, "Invalid schedule query");
  }
}
