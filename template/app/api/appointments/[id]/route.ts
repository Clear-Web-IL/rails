import { getInjection } from "../../../../di/container";
import {
  ChangeRejected,
  InvalidBooking,
  SlotTaken,
  UnknownAppointment,
} from "../../../../src/entities/errors/appointment";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  try {
    const appointment = await getInjection("rescheduleController")(id, body);
    return Response.json(appointment);
  } catch (error) {
    if (error instanceof InvalidBooking)
      return Response.json({ error: "Invalid reschedule" }, { status: 400 });
    if (error instanceof UnknownAppointment)
      return Response.json({ error: "Unknown appointment" }, { status: 404 });
    if (error instanceof ChangeRejected)
      return Response.json({ error: "Reschedule rejected" }, { status: 409 });
    if (error instanceof SlotTaken)
      return Response.json(
        { error: "Overlapping appointment" },
        { status: 409 },
      );
    throw error;
  }
}
