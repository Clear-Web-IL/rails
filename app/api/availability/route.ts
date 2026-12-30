import { getInjection } from "@/di/container";
import { routeError } from "@/app/api/_lib/http";

export async function GET(request: Request) {
  try {
    const query = Object.fromEntries(new URL(request.url).searchParams);
    const result = await getInjection("IGetAvailabilityController")(query);
    return Response.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return routeError(error);
  }
}
