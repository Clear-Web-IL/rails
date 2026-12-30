import { expect, it, vi } from "vitest";

import type { ICreateAppointmentUseCase } from "@/src/application/use-cases/appointments/create-appointment.use-case";
import {
  getAppointmentUseCase,
  type IGetAppointmentUseCase,
} from "@/src/application/use-cases/appointments/get-appointment.use-case";
import {
  AuthorizationError,
  ConflictError,
  InputParseError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { Appointment } from "@/src/entities/models/appointment";
import type { Principal } from "@/src/entities/models/principal";
import { AppointmentsRepositoryMock } from "@/src/infrastructure/repositories/appointments.repository.mock";
import {
  createAppointmentController,
  getAppointmentController,
} from "@/src/interface-adapters/controllers/appointments/appointments.controller";

const principal: Principal = {
  id: "customer",
  roles: ["customer"],
  workerIds: [],
  guest: false,
};
const input = {
  serviceId: "cut",
  start: Date.parse("2027-01-05T07:00:00Z"),
};
const confirmation = {
  ...input,
  id: "booking",
  workerId: "noa",
  end: Date.parse("2027-01-05T07:30:00Z"),
  status: "booked",
} as const;
const appointment: Appointment = {
  ...confirmation,
  ownerId: principal.id,
  createdAt: Date.parse("2027-01-04T06:00:00Z"),
};

it("passes the authenticated caller and presents only confirmation fields", async () => {
  const useCase = vi.fn<ICreateAppointmentUseCase>().mockResolvedValue(appointment);

  await expect(createAppointmentController(useCase)(principal, input))
    .resolves.toStrictEqual(confirmation);
  expect(useCase).toHaveBeenCalledExactlyOnceWith(principal, input);
});

it.each([
  { body: { ...input, start: String(input.start) } },
  { body: { start: input.start } },
  { body: { ...input, workerId: "" } },
  { body: { ...input, ownerId: "another-customer" } },
  { body: null },
])("rejects malformed or unexpected booking input: $body", async ({ body }) => {
  const useCase = vi.fn<ICreateAppointmentUseCase>();
  const create = createAppointmentController(useCase);

  await expect(create(principal, body)).rejects.toBeInstanceOf(InputParseError);
  expect(useCase).not.toHaveBeenCalled();
});

it("preserves the booking conflict from the use case", async () => {
  const conflict = new ConflictError("That time is no longer available");
  const useCase = vi.fn<ICreateAppointmentUseCase>().mockRejectedValue(conflict);

  await expect(createAppointmentController(useCase)(principal, input))
    .rejects.toBe(conflict);
});

it.each(["", 100, null])("rejects an invalid appointment ID: %s", async (id) => {
  const useCase = vi.fn<IGetAppointmentUseCase>();
  const get = getAppointmentController(useCase);

  await expect(get(principal, id)).rejects.toBeInstanceOf(InputParseError);
  expect(useCase).not.toHaveBeenCalled();
});

it("presents a saved confirmation while preserving use-case access checks", async () => {
  const get = getAppointmentController(
    getAppointmentUseCase(new AppointmentsRepositoryMock([appointment])),
  );

  await expect(get(principal, appointment.id)).resolves.toStrictEqual(confirmation);
  await expect(
    get({ ...principal, id: "another-customer" }, appointment.id),
  ).rejects.toBeInstanceOf(AuthorizationError);
  await expect(get(principal, "missing")).rejects.toBeInstanceOf(NotFoundError);
});
