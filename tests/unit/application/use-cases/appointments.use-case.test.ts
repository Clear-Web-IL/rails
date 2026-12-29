import { expect, it } from "vitest";
import { cancelAppointmentUseCase } from "@/src/application/use-cases/appointments/cancel-appointment.use-case";
import { createAppointmentUseCase } from "@/src/application/use-cases/appointments/create-appointment.use-case";
import { getAppointmentUseCase } from "@/src/application/use-cases/appointments/get-appointment.use-case";
import { getAvailabilityUseCase } from "@/src/application/use-cases/appointments/get-availability.use-case";
import { listAppointmentsUseCase } from "@/src/application/use-cases/appointments/list-appointments.use-case";
import { rescheduleAppointmentUseCase } from "@/src/application/use-cases/appointments/reschedule-appointment.use-case";
import { BookingRuleError, ConflictError } from "@/src/entities/errors/common";
import { appointmentInterval } from "@/src/entities/models/appointment";
import type { Principal } from "@/src/entities/models/principal";
import { epochFromZonedDateAndMinute } from "@/src/entities/models/zoned-time";
import { AppointmentsRepositoryMock } from "@/src/infrastructure/repositories/appointments.repository.mock";
import { ServicesRepositoryMock } from "@/src/infrastructure/repositories/services.repository.mock";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";
import { ClockServiceMock } from "@/src/infrastructure/services/clock.service.mock";

const customer: Principal = {
  id: "dana",
  roles: ["customer"],
  workerIds: [],
  guest: false,
};

function availability(settings = new SettingsRepositoryMock()) {
  return getAvailabilityUseCase(
    new WorkersRepositoryMock(),
    new ServicesRepositoryMock(),
    new AppointmentsRepositoryMock(),
    settings,
    new ClockServiceMock(Date.parse("2027-01-05T06:00:00.000Z")),
  );
}

it("lists open slots for a worker who offers the service", async () => {
  const slots = await availability()({
    workerId: "noa",
    serviceId: "cut",
    date: "2027-01-05",
  });

  expect(slots[0]).toEqual(
    appointmentInterval(
      epochFromZonedDateAndMinute("2027-01-05", 9 * 60, "Asia/Jerusalem"),
      30,
    ),
  );
});

it("rejects availability when the worker does not offer the service", async () => {
  await expect(
    availability()({
      workerId: "omar",
      serviceId: "style",
      date: "2027-01-05",
    }),
  ).rejects.toBeInstanceOf(BookingRuleError);
});

it("rejects availability when booking is disabled or the date is invalid", async () => {
  const settings = new SettingsRepositoryMock();
  await settings.update({ bookingEnabled: false });
  await expect(
    availability(settings)({
      workerId: "noa",
      serviceId: "cut",
      date: "2027-01-05",
    }),
  ).rejects.toBeInstanceOf(BookingRuleError);

  await expect(
    availability()({
      workerId: "noa",
      serviceId: "cut",
      date: "05-01-2027",
    }),
  ).rejects.toBeInstanceOf(BookingRuleError);
});

it("books, lists, reschedules, and cancels an appointment", async () => {
  const appointments = new AppointmentsRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const services = new ServicesRepositoryMock();
  const settings = new SettingsRepositoryMock();
  const clock = new ClockServiceMock(Date.parse("2027-01-05T06:00:00.000Z"));
  const start = epochFromZonedDateAndMinute(
    "2027-01-05",
    9 * 60,
    "Asia/Jerusalem",
  );

  const created = await createAppointmentUseCase(
    workers,
    services,
    appointments,
    settings,
    clock,
  )(customer, { start, workerId: "noa", serviceId: "cut" });

  expect(created.ownerId).toBe("dana");
  expect(await getAppointmentUseCase(appointments)(customer, created.id)).toEqual(
    created,
  );
  expect(await listAppointmentsUseCase(appointments)(customer)).toEqual([
    created,
  ]);

  const moved = await rescheduleAppointmentUseCase(
    appointments,
    workers,
    services,
    settings,
    clock,
  )(customer, created.id, {
    start: epochFromZonedDateAndMinute("2027-01-05", 10 * 60, "Asia/Jerusalem"),
  });
  expect(moved.start).toBeGreaterThan(created.start);

  await expect(
    createAppointmentUseCase(
      workers,
      services,
      appointments,
      settings,
      clock,
    )(customer, {
      start: moved.start,
      workerId: "noa",
      serviceId: "cut",
    }),
  ).rejects.toBeInstanceOf(ConflictError);

  await expect(
    createAppointmentUseCase(
      workers,
      services,
      appointments,
      settings,
      clock,
    )(customer, {
      start: epochFromZonedDateAndMinute(
        "2027-01-05",
        18 * 60,
        "Asia/Jerusalem",
      ),
      workerId: "noa",
      serviceId: "cut",
    }),
  ).rejects.toBeInstanceOf(ConflictError);

  expect(
    (
      await cancelAppointmentUseCase(appointments, settings, clock)(
        customer,
        created.id,
      )
    ).status,
  ).toBe("cancelled");
});
