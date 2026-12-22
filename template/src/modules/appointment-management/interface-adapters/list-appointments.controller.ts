import type { ListAppointments } from "../application/use-cases/list-appointments.use-case";
import type { Appointment } from "../entities/appointment";
import type { Principal } from "../../authentication/public";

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
