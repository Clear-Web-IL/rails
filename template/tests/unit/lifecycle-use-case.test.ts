import { expect, it, vi } from "vitest";
import { cancelAppointment } from "@/src/modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import { rescheduleAppointment } from "@/src/modules/appointment-management/application/use-cases/reschedule-appointment.use-case";
import {
  ChangeRejected,
  Forbidden,
  InvalidBooking,
  PastStart,
  SlotTaken,
  UnknownAppointment,
} from "@/src/core/errors";
import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";
import { appointments, catalog, dana, noaStaff, omarStaff, yael } from "../fakes";

const start = Date.parse("2027-01-05T10:00:00Z");
const booked: Appointment = {
  id: "a1",
  workerId: "noa",
  serviceId: "cut",
  ownerId: "dana",
  start,
  end: start + 30 * 60_000,
  status: "booked",
};

function repository(overrides: Record<string, unknown> = {}) {
  return appointments({
    get: async () => booked,
    cancel: async () => ({ ...booked, status: "cancelled" as const }),
    reschedule: async (_id: string, interval: { start: number; end: number }) => ({
      ...booked,
      ...interval,
    }),
    ...overrides,
  });
}

it("cancels through the substituted lifecycle rule and injected clock", async () => {
  const allowed = vi.fn(() => true);
  const cancel = vi.fn(async () => ({ ...booked, status: "cancelled" as const }));
  const clock = vi.fn(() => start - 3 * 60 * 60_000);
  expect(
    await cancelAppointment(repository({ cancel }), clock, allowed)(dana, "a1"),
  ).toMatchObject({ status: "cancelled" });
  expect(allowed).toHaveBeenCalledWith(
    booked,
    start - 3 * 60 * 60_000,
    0,
  );
  expect(cancel).toHaveBeenCalledWith("a1");
});

it("rejects unknown, late and repeated cancellations without HTTP", async () => {
  const clock = () => start - 3 * 60 * 60_000;
  await expect(
    cancelAppointment(repository({ get: async () => null }), clock)(
      dana,
      "missing",
    ),
  ).rejects.toThrow(UnknownAppointment);
  await expect(
    cancelAppointment(repository(), () => start + 1)(dana, "a1"),
  ).rejects.toThrow(ChangeRejected);
  await expect(
    cancelAppointment(
      repository({
        get: async () => ({ ...booked, status: "cancelled" }),
      }),
      clock,
    )(dana, "a1"),
  ).rejects.toThrow(ChangeRejected);
});

it("hides another customer's appointment and denies an unassigned worker", async () => {
  const cancel = vi.fn(async () => ({ ...booked, status: "cancelled" as const }));
  const clock = () => start - 3 * 60 * 60_000;
  await expect(
    cancelAppointment(repository({ cancel }), clock)(yael, "a1"),
  ).rejects.toThrow(UnknownAppointment);
  await expect(
    cancelAppointment(repository({ cancel }), clock)(omarStaff, "a1"),
  ).rejects.toThrow(Forbidden);
  expect(cancel).not.toHaveBeenCalled();
  expect(
    await cancelAppointment(repository({ cancel }), clock)(noaStaff, "a1"),
  ).toMatchObject({ status: "cancelled" });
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
    )(dana, "a1", next),
  ).toMatchObject({ start: next, end: next + 30 * 60_000 });
  expect(interval).toHaveBeenCalledWith(next, 30);
});

it("rejects a move onto a past start and leaves the original appointment", async () => {
  const reschedule = vi.fn(async (_id, moved) => ({ ...booked, ...moved }));
  await expect(
    rescheduleAppointment(
      repository({ reschedule }),
      catalog(),
      () => Date.parse("2027-01-05T07:00:00Z") + 1,
    )(dana, "a1", Date.parse("2027-01-05T07:00:00Z")),
  ).rejects.toThrow(PastStart);
  expect(reschedule).not.toHaveBeenCalled();
});

it("keeps the original slot when a move conflicts or leaves working hours", async () => {
  const clock = () => start - 3 * 60 * 60_000;
  await expect(
    rescheduleAppointment(
      repository({ reschedule: async () => null }),
      catalog(),
      clock,
    )(dana, "a1", Date.parse("2027-01-05T11:00:00Z")),
  ).rejects.toThrow(SlotTaken);
  await expect(
    rescheduleAppointment(repository(), catalog(), clock)(
      dana,
      "a1",
      Date.parse("2027-01-05T06:00:00Z"),
    ),
  ).rejects.toThrow(InvalidBooking);
});
