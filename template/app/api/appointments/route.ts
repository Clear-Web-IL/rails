import { getInjection } from "../../../di/container";
import {
  InvalidBooking,
  SlotTaken,
} from "../../../src/entities/errors/appointment";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  try {
    const appointment = await getInjection("controller")(body);
    return Response.json(appointment, { status: 201 });
  } catch (error) {
    if (error instanceof InvalidBooking)
      return Response.json(
        { error: "Expected ISO start with UTC offset" },
        { status: 400 },
      );
    if (error instanceof SlotTaken)
      return Response.json(
        { error: "Overlapping appointment" },
        { status: 409 },
      );
    throw error;
  }
}
