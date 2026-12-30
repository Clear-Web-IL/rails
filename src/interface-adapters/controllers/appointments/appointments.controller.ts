import { z } from "zod";

import type { ICreateAppointmentUseCase } from "@/src/application/use-cases/appointments/create-appointment.use-case";
import type { IGetAppointmentUseCase } from "@/src/application/use-cases/appointments/get-appointment.use-case";
import { InputParseError } from "@/src/entities/errors/common";
import {
  createAppointmentSchema,
  type Appointment,
} from "@/src/entities/models/appointment";
import type { Principal } from "@/src/entities/models/principal";

const createInputSchema = createAppointmentSchema.strict();
const appointmentIdSchema = z.string().min(1);

function present({ id, start, end, workerId, serviceId, status }: Appointment) {
  return { id, start, end, workerId, serviceId, status };
}

export type ICreateAppointmentController = ReturnType<
  typeof createAppointmentController
>;
export type IGetAppointmentController = ReturnType<
  typeof getAppointmentController
>;

export const createAppointmentController =
  (createAppointment: ICreateAppointmentUseCase) =>
  async (principal: Principal, input: unknown) => {
    const parsed = createInputSchema.safeParse(input);
    if (!parsed.success) {
      throw new InputParseError("Invalid appointment input", {
        cause: parsed.error,
      });
    }

    return present(await createAppointment(principal, parsed.data));
  };

export const getAppointmentController =
  (getAppointment: IGetAppointmentUseCase) =>
  async (principal: Principal, id: unknown) => {
    const parsed = appointmentIdSchema.safeParse(id);
    if (!parsed.success) {
      throw new InputParseError("Invalid appointment ID", {
        cause: parsed.error,
      });
    }

    return present(await getAppointment(principal, parsed.data));
  };
