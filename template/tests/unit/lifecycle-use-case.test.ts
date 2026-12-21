import { expect, it, vi } from "vitest";
import { cancelAppointment } from "../../src/application/use-cases/appointments/cancel-appointment.use-case";
import { rescheduleAppointment } from "../../src/application/use-cases/appointments/reschedule-appointment.use-case";
import {
  ChangeRejected,
  InvalidBooking,
  SlotTaken,
  UnknownAppointment,
} from "../../src/entities/errors/appointment";
import type { Appointment } from "../../src/entities/models/appointment";
import { namedWorker } from "../../src/entities/models/schedule";
import type { CatalogRepository } from "../../src/application/repositories/catalog.repository.interface";

const start = Date.parse("2027-01-05T10:00:00Z");
const booked: Appointment = {
  id: "a1",
  workerId: "noa",
  serviceId: "cut",
  start,
  end: start + 30 * 60_000,
  status: "booked",
};
const hours = [
  { weekday: 2 as const, startMinute: 9 * 60, endMinute: 17 * 60 },
];

function catalog(): CatalogRepository {
  return {
    timeZone: async () => "Asia/Jerusalem",
    getService: async () => ({ id: "cut", name: "Cut", durationMinutes: 45 }),
    getWorker: async (id) =>
      id === "noa" ? namedWorker("noa", "Noa", hours) : null,
    updateServiceDuration: async () => null,
  };
}

function repository(overrides: Record<string, unknown> = {}) {
  return {
    reserve: async () => null,
    list: async () => [],
    get: async () => booked,
    cancel: async () => ({ ...booked, status: "cancelled" as const }),
    reschedule: async (_id: string, interval: { start: number; end: number }) => ({
      ...booked,
      ...interval,
    }),
    ...overrides,
  };
}

it("cancels through the substituted lifecycle rule and injected clock", async () => {
  const allowed = vi.fn(() => true);
  const cancel = vi.fn(async () => ({ ...booked, status: "cancelled" as const }));
  const clock = vi.fn(() => start - 3 * 60 * 60_000);
  expect(
    await cancelAppointment(repository({ cancel }), clock, allowed)("a1"),
  ).toMatchObject({ status: "cancelled" });
  expect(allowed).toHaveBeenCalledWith(booked, start - 3 * 60 * 60_000);
  expect(cancel).toHaveBeenCalledWith("a1");
});

it("rejects unknown, late and repeated cancellations without HTTP", async () => {
  const clock = () => start - 3 * 60 * 60_000;
  await expect(
    cancelAppointment(repository({ get: async () => null }), clock)("missing"),
  ).rejects.toThrow(UnknownAppointment);
  await expect(
    cancelAppointment(repository(), () => start - 60 * 60_000)("a1"),
  ).rejects.toThrow(ChangeRejected);
  await expect(
    cancelAppointment(
      repository({
        get: async () => ({ ...booked, status: "cancelled" }),
      }),
      clock,
    )("a1"),
  ).rejects.toThrow(ChangeRejected);
});

it("reschedules with the stored duration and substituted interval", async () => {
  const interval = vi.fn((value: number, durationMinutes: number) => ({
    start: value,
    end: value + durationMinutes * 60_000,
  }));
  const reschedule = vi.fn(async (_id, moved) => ({ ...booked, ...moved }));
  const next = Date.parse("2027-01-05T11:00:00Z");
  expect(
    await rescheduleAppointment(
      repository({ reschedule }),
      catalog(),
      () => start - 3 * 60 * 60_000,
      interval,
    )("a1", next),
  ).toMatchObject({ start: next, end: next + 30 * 60_000 });
  expect(interval).toHaveBeenCalledWith(next, 30);
});

it("keeps the original slot when a move conflicts or leaves working hours", async () => {
  const clock = () => start - 3 * 60 * 60_000;
  await expect(
    rescheduleAppointment(
      repository({ reschedule: async () => null }),
      catalog(),
      clock,
    )("a1", Date.parse("2027-01-05T11:00:00Z")),
  ).rejects.toThrow(SlotTaken);
  await expect(
    rescheduleAppointment(repository(), catalog(), clock)(
      "a1",
      Date.parse("2027-01-05T06:00:00Z"),
    ),
  ).rejects.toThrow(InvalidBooking);
});
