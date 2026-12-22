import { expect, it, vi } from "vitest";
import { bookAppointment } from "../../src/modules/appointment-management/application/use-cases/book-appointment.use-case";
import { listAvailability } from "../../src/modules/appointment-management/application/use-cases/list-availability.use-case";
import {
  Forbidden,
  InvalidBooking,
  SlotTaken,
} from "../../src/core/errors";
import {
  appointmentInterval,
  overlaps,
} from "../../src/modules/appointment-management/entities/appointment";
import { appointments, catalog, dana, hoursForNoa, noaStaff } from "../fakes";

const start = Date.parse("2027-01-05T10:00:00Z");
const request = { start, serviceId: "cut", workerId: "noa" };

it("allows touching intervals on either side", () => {
  const a = appointmentInterval(0, 30);
  const b = appointmentInterval(a.end, 30);
  expect(overlaps(a, b)).toBe(false);
  expect(overlaps(b, a)).toBe(false);
  expect(overlaps(a, appointmentInterval(a.end - 1, 30))).toBe(true);
});

it("reserves the service duration through the supplied port", async () => {
  const reserve = vi.fn(async (booking) => ({
    ...booking,
    id: "abc",
    status: "booked" as const,
  }));
  expect(
    await bookAppointment(appointments({ reserve }), catalog())(dana, request),
  ).toEqual({
    id: "abc",
    start,
    end: start + 1800000,
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
    status: "booked",
  });
  expect(reserve).toHaveBeenCalledOnce();
});

it("uses the substituted domain interval", async () => {
  const interval = vi.fn((value: number, durationMinutes: number) => ({
    start: value,
    end: value + durationMinutes,
  }));
  const reserve = vi.fn(async (booking) => ({
    ...booking,
    id: "abc",
    status: "booked" as const,
  }));
  expect(
    await bookAppointment(
      appointments({ reserve }),
      catalog(),
      interval,
    )(dana, { start, serviceId: "cut", workerId: "noa" }),
  ).toEqual({
    id: "abc",
    start,
    end: start + 30,
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
    status: "booked",
  });
  expect(interval).toHaveBeenCalledWith(start, 30);
  expect(reserve).toHaveBeenCalledWith({
    start,
    end: start + 30,
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
  });
});

it("rejects unknown selections and out-of-hours intervals without HTTP", async () => {
  const reserve = vi.fn(async (booking) => ({ ...booking, id: "abc" }));
  const book = bookAppointment(appointments({ reserve }), catalog());
  await expect(
    book(dana, { start, serviceId: "missing", workerId: "noa" }),
  ).rejects.toThrow(InvalidBooking);
  await expect(
    book(dana, { start, serviceId: "cut", workerId: "missing" }),
  ).rejects.toThrow(InvalidBooking);
  await expect(
    book(dana, {
      start: Date.parse("2027-01-05T06:00:00Z"),
      serviceId: "cut",
      workerId: "noa",
    }),
  ).rejects.toThrow(InvalidBooking);
  expect(reserve).not.toHaveBeenCalled();
});

it("propagates a conflict without HTTP", async () => {
  await expect(
    bookAppointment(appointments({ reserve: async () => null }), catalog())(
      dana,
      request,
    ),
  ).rejects.toThrow(SlotTaken);
});

it("rejects a worker booking an unassigned schedule without reserving", async () => {
  const reserve = vi.fn(async (booking) => ({
    ...booking,
    id: "abc",
    status: "booked" as const,
  }));
  await expect(
    bookAppointment(appointments({ reserve }), catalog())(noaStaff, {
      ...request,
      workerId: "omar",
    }),
  ).rejects.toThrow(Forbidden);
  expect(reserve).not.toHaveBeenCalled();
});

it("asks the domain for slots using the catalog duration and worker hours", async () => {
  const slots = vi.fn(() => [{ start, end: start + 1 }]);
  const list = vi.fn(async () => []);
  expect(
    await listAvailability(appointments({ list }), catalog(), slots)({
      serviceId: "cut",
      workerId: "noa",
      date: "2027-01-05",
    }),
  ).toEqual([{ start, end: start + 1 }]);
  expect(slots).toHaveBeenCalledWith({
    date: "2027-01-05",
    durationMinutes: 30,
    hours: hoursForNoa,
    timeZone: "Asia/Jerusalem",
    booked: [],
  });
});
