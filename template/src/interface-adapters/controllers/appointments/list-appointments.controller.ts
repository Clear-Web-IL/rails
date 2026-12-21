import type { ListAppointments } from "../../../application/use-cases/appointments/list-appointments.use-case";
import type { Appointment } from "../../../entities/models/appointment";
import type { Principal } from "../../../entities/models/principal";

function present({
  id,
  start,
  end,
  workerId,
  serviceId,
  ownerId,
  status,
}: Appointment) {
  return {
    id,
    workerId,
    serviceId,
    ownerId,
    status,
    start: new Date(start).toISOString(),
    end: new Date(end).toISOString(),
  };
}

export const listAppointmentsController =
  (list: ListAppointments) => async (principal: Principal) => ({
    appointments: (await list(principal)).map(present),
  });
