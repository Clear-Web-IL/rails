import { expect, it } from "vitest";
import { appointmentInterval } from "@/src/entities/models/appointment";
import { AppointmentsRepository } from "@/src/infrastructure/repositories/appointments.repository";

const start = Date.parse("2027-01-05T10:00:00.000Z");

it("creates, lists, updates, and deletes an appointment", async () => {
  const repository = new AppointmentsRepository();
  const created = await repository.create({
    workerId: "noa",
    serviceId: "cut",
    ownerId: "dana",
    status: "booked",
    createdAt: start,
    ...appointmentInterval(start, 30),
  });

  expect(await repository.getById(created.id)).toEqual(created);
  expect(await repository.listByWorkerId("noa")).toEqual([created]);
  expect(await repository.listByOwnerId("dana")).toEqual([created]);

  const cancelled = await repository.update(created.id, { status: "cancelled" });
  expect(cancelled?.status).toBe("cancelled");
  expect(await repository.update("missing", { status: "cancelled" })).toBeNull();

  expect(await repository.delete(created.id)).toBe(true);
  expect(await repository.getById(created.id)).toBeNull();
});
