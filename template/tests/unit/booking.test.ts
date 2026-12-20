import { expect, it, vi } from "vitest";
import { bookAppointment } from "../../src/application/use-cases/appointments/book-appointment.use-case";
import { SlotTaken } from "../../src/entities/errors/appointment";
import {
  appointmentInterval,
  overlaps,
} from "../../src/entities/models/appointment";

it("allows touching intervals on either side", () => {
  const a = appointmentInterval(0);
  const b = appointmentInterval(a.end);
  expect(overlaps(a, b)).toBe(false);
  expect(overlaps(b, a)).toBe(false);
  expect(overlaps(a, appointmentInterval(a.end - 1))).toBe(true);
});
it("reserves exactly thirty minutes through the supplied port", async () => {
  const reserve = vi.fn(async (interval) => ({ ...interval, id: "abc" }));
  expect(await bookAppointment({ reserve })(0)).toEqual({
    id: "abc",
    start: 0,
    end: 1800000,
  });
  expect(reserve).toHaveBeenCalledOnce();
});
it("uses the substituted domain interval", async () => {
  const interval = vi.fn((start: number) => ({ start, end: start + 1 }));
  const reserve = vi.fn(async (value) => ({ ...value, id: "abc" }));
  expect(await bookAppointment({ reserve }, interval)(10)).toEqual({
    id: "abc",
    start: 10,
    end: 11,
  });
  expect(interval).toHaveBeenCalledWith(10);
  expect(reserve).toHaveBeenCalledWith({ start: 10, end: 11 });
});
it("propagates a conflict without HTTP", async () => {
  await expect(
    bookAppointment({ reserve: async () => null })(0),
  ).rejects.toThrow(SlotTaken);
});
