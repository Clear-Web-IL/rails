import { getInjection } from "../../../di/container";
import { InvalidBooking } from "../../../src/entities/errors/appointment";

export async function GET(request: Request) {
  const query = Object.fromEntries(new URL(request.url).searchParams);
  try {
    const availability = await getInjection("availabilityController")(query);
    return Response.json(availability);
  } catch (error) {
    if (error instanceof InvalidBooking)
      return Response.json({ error: "Invalid availability query" }, { status: 400 });
    throw error;
  }
}
