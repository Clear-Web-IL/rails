import { expect, it, vi } from "vitest";
import { bookAppointment } from "@/src/modules/appointment-management/application/use-cases/book-appointment.use-case";
import { cancelAppointment } from "@/src/modules/appointment-management/application/use-cases/cancel-appointment.use-case";
import { listWorkers } from "@/src/modules/worker-management/application/use-cases/list-workers.use-case";
import { namedWorker } from "@/src/modules/worker-management/entities/hours";
import { updateSettings } from "@/src/composition/update-settings";
import { ChangeRejected, Forbidden, InvalidBooking } from "@/src/core/errors";
import type { Appointment } from "@/src/modules/appointment-management/entities/appointment";
import {
  admin,
  appointments,
  catalog,
  config,
  dana,
  workers,
} from "../fakes";

const start = Date.parse("2027-01-05T10:00:00Z");
const booked: Appointment = {
  id: "a1",
  workerId: "omar",
  serviceId: "cut",
  ownerId: "dana",
  start,
  end: start + 30 * 60_000,
  status: "booked",
};

it("rejects cancellation when the capability is disabled and leaves the row unchanged", async () => {
  const cancel = vi.fn(async () => ({ ...booked, status: "cancelled" as const }));
  await expect(
    cancelAppointment(
      appointments({ get: async () => booked, cancel }),
      () => start - 3 * 60 * 60_000,
      undefined,
      config({
        settings: async () => ({
          bookingEnabled: true,
          cancellationEnabled: false,
          rescheduleEnabled: true,
          changeCutoffMinutes: 120,
          workerMode: "multiple",
          guestBookingEnabled: true,
          guestRetentionDays: 30,
        }),
      }),
    )(dana, "a1"),
  ).rejects.toThrow(ChangeRejected);
  expect(cancel).not.toHaveBeenCalled();
});

it("hides extra workers in single-worker mode and rejects booking them", async () => {
  const staff = workers({
    listWorkers: async () => [
      namedWorker("noa", "Noa", [], { he: "נועה" }),
      namedWorker("omar", "Omar", [], { he: "עומר" }),
    ],
    getWorker: async (id) =>
      id === "omar" ? namedWorker("omar", "Omar", [], { he: "עומר" }) : null,
  });
  const settings = config({
    settings: async () => ({
      bookingEnabled: true,
      cancellationEnabled: true,
      rescheduleEnabled: true,
      changeCutoffMinutes: 120,
      workerMode: "single",
      guestBookingEnabled: true,
      guestRetentionDays: 30,
    }),
  });
  await expect(listWorkers(staff, settings)()).resolves.toEqual([
    namedWorker("noa", "Noa", [], { he: "נועה" }),
  ]);
  await expect(
    bookAppointment(
      appointments(),
      catalog({
        getWorker: async (id) =>
          id === "omar"
            ? {
                id: "omar",
                hours: [{ weekday: 2, startMinute: 9 * 60, endMinute: 17 * 60 }],
              }
            : null,
      }),
      undefined,
      settings,
    )(dana, { start, serviceId: "cut", workerId: "omar" }),
  ).rejects.toThrow(InvalidBooking);
});

it("lets only an administrator change capability settings", async () => {
  const save = vi.fn(async (next) => next);
  await expect(
    updateSettings(config({ updateSettings: save }))(dana, {
      cancellationEnabled: false,
    }),
  ).rejects.toThrow(Forbidden);
  expect(save).not.toHaveBeenCalled();
  await expect(
    updateSettings(config({ updateSettings: save }))(admin, {
      cancellationEnabled: false,
    }),
  ).resolves.toMatchObject({ cancellationEnabled: false });
});
