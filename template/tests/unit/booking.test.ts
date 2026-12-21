import { expect, it, vi } from "vitest";
import { bookAppointment } from "../../src/application/use-cases/appointments/book-appointment.use-case";
import { listAvailability } from "../../src/application/use-cases/appointments/list-availability.use-case";
import {
  InvalidBooking,
  SlotTaken,
} from "../../src/entities/errors/appointment";
import {
  appointmentInterval,
  overlaps,
} from "../../src/entities/models/appointment";
import { namedWorker } from "../../src/entities/models/schedule";
import type { CatalogRepository } from "../../src/application/repositories/catalog.repository.interface";

const start = Date.parse("2027-01-05T10:00:00Z");
const hours = [
  { weekday: 2 as const, startMinute: 9 * 60, endMinute: 17 * 60 },
];

function catalog(
  overrides: Partial<CatalogRepository> = {},
): CatalogRepository {
  return {
    timeZone: async () => "Asia/Jerusalem",
    getService: async (id) =>
      id === "cut" ? { id: "cut", name: "Cut", durationMinutes: 30 } : null,
    getWorker: async (id) =>
      id === "noa" ? namedWorker("noa", "Noa", hours) : null,
    updateServiceDuration: async () => null,
    ...overrides,
  };
}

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
    await bookAppointment(
      {
        reserve,
        list: async () => [],
        get: async () => null,
        cancel: async () => null,
        reschedule: async () => null,
      },
      catalog(),
    )(request),
  ).toEqual({
    id: "abc",
    start,
    end: start + 1800000,
    workerId: "noa",
    serviceId: "cut",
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
      {
        reserve,
        list: async () => [],
        get: async () => null,
        cancel: async () => null,
        reschedule: async () => null,
      },
      catalog(),
      interval,
    )({ start, serviceId: "cut", workerId: "noa" }),
  ).toEqual({
    id: "abc",
    start,
    end: start + 30,
    workerId: "noa",
    serviceId: "cut",
    status: "booked",
  });
  expect(interval).toHaveBeenCalledWith(start, 30);
  expect(reserve).toHaveBeenCalledWith({
    start,
    end: start + 30,
    workerId: "noa",
    serviceId: "cut",
  });
});

it("rejects unknown selections and out-of-hours intervals without HTTP", async () => {
  const reserve = vi.fn(async (booking) => ({ ...booking, id: "abc" }));
  const book = bookAppointment(
    {
      reserve,
      list: async () => [],
      get: async () => null,
      cancel: async () => null,
      reschedule: async () => null,
    },
    catalog(),
  );
  await expect(
    book({ start, serviceId: "missing", workerId: "noa" }),
  ).rejects.toThrow(InvalidBooking);
  await expect(
    book({ start, serviceId: "cut", workerId: "missing" }),
  ).rejects.toThrow(InvalidBooking);
  await expect(
    book({
      start: Date.parse("2027-01-05T06:00:00Z"),
      serviceId: "cut",
      workerId: "noa",
    }),
  ).rejects.toThrow(InvalidBooking);
  expect(reserve).not.toHaveBeenCalled();
});

it("propagates a conflict without HTTP", async () => {
  await expect(
    bookAppointment(
      {
        reserve: async () => null,
        list: async () => [],
        get: async () => null,
        cancel: async () => null,
        reschedule: async () => null,
      },
      catalog(),
    )(request),
  ).rejects.toThrow(SlotTaken);
});

it("asks the domain for slots using the catalog duration and worker hours", async () => {
  const slots = vi.fn(() => [{ start, end: start + 1 }]);
  const list = vi.fn(async () => []);
  expect(
    await listAvailability(
      {
        reserve: async () => null,
        list,
        get: async () => null,
        cancel: async () => null,
        reschedule: async () => null,
      },
      catalog(),
      slots,
    )(
      { serviceId: "cut", workerId: "noa", date: "2027-01-05" },
    ),
  ).toEqual([{ start, end: start + 1 }]);
  expect(slots).toHaveBeenCalledWith({
    date: "2027-01-05",
    durationMinutes: 30,
    hours,
    timeZone: "Asia/Jerusalem",
    booked: [],
  });
});
