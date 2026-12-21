import { z } from "zod";
import type { BookAppointment } from "../../../application/use-cases/appointments/book-appointment.use-case";
import { InvalidBooking } from "../../../entities/errors/appointment";
import type { Appointment } from "../../../entities/models/appointment";

const input = z.object({
  start: z.iso.datetime({ offset: true }),
  serviceId: z.string().min(1),
  workerId: z.string().min(1),
});

function presentAppointment({
  id,
  start,
  end,
  workerId,
  serviceId,
  status,
}: Appointment) {
  return {
    id,
    workerId,
    serviceId,
    status,
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
  };
}

export const bookAppointmentController =
  (book: BookAppointment) => async (body: unknown) => {
    const parsed = input.safeParse(body);
    if (!parsed.success) throw new InvalidBooking();
    const start = Date.parse(parsed.data.start);
    if (!Number.isFinite(start)) throw new InvalidBooking();
    return presentAppointment(
      await book({
        start,
        serviceId: parsed.data.serviceId,
        workerId: parsed.data.workerId,
      }),
    );
  };
