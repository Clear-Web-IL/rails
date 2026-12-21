import { getInjection } from "../../../../../di/container";
import {
  ChangeRejected,
  InvalidBooking,
  UnknownAppointment,
} from "../../../../../src/entities/errors/appointment";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    const appointment = await getInjection("cancelController")(id);
    return Response.json(appointment);
  } catch (error) {
    if (error instanceof InvalidBooking)
      return Response.json({ error: "Invalid cancellation" }, { status: 400 });
    if (error instanceof UnknownAppointment)
      return Response.json({ error: "Unknown appointment" }, { status: 404 });
    if (error instanceof ChangeRejected)
      return Response.json({ error: "Cancellation rejected" }, { status: 409 });
    throw error;
  }
}
