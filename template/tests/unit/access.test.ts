import { expect, it } from "vitest";
import {
  bookingOwner,
  appointmentAccess,
  canAccessAppointment,
  canBook,
  canViewSchedule,
  hidesAppointment,
} from "../../src/modules/appointment-management/entities/access";
import type { Appointment } from "../../src/modules/appointment-management/entities/appointment";
import { canAdminister, type Principal } from "../../src/modules/authentication/public";

const dana: Principal = { id: "dana", role: "customer", workerIds: [] };
const yael: Principal = { id: "yael", role: "customer", workerIds: [] };
const noa: Principal = { id: "noa-staff", role: "worker", workerIds: ["noa"] };
const omar: Principal = { id: "omar-staff", role: "worker", workerIds: ["omar"] };
const admin: Principal = { id: "admin", role: "administrator", workerIds: [] };

const owned: Appointment = {
  id: "a1",
  workerId: "noa",
  serviceId: "cut",
  ownerId: "dana",
  status: "booked",
  start: 0,
  end: 1,
};
const ownerless: Appointment = { ...owned, ownerId: null };

it("takes booking ownership from the customer identity and keeps staff bookings unowned", () => {
  expect(bookingOwner(dana)).toBe("dana");
  expect(bookingOwner(noa)).toBeNull();
  expect(bookingOwner(admin)).toBeNull();
});

it("lets customers book any worker and workers book only assigned schedules", () => {
  expect(canBook(dana, "omar")).toBe(true);
  expect(canBook(noa, "noa")).toBe(true);
  expect(canBook(noa, "omar")).toBe(false);
  expect(canBook(admin, "omar")).toBe(true);
});

it("hides another customer's appointment and keeps ownerless rows staff-managed", () => {
  expect(canAccessAppointment(dana, owned)).toBe(true);
  expect(canAccessAppointment(yael, owned)).toBe(false);
  expect(hidesAppointment(yael, owned)).toBe(true);
  expect(canAccessAppointment(dana, ownerless)).toBe(false);
  expect(hidesAppointment(dana, ownerless)).toBe(true);
  expect(canAccessAppointment(noa, ownerless)).toBe(true);
  expect(canAccessAppointment(omar, owned)).toBe(false);
  expect(canAccessAppointment(admin, owned)).toBe(true);
  expect(appointmentAccess(yael, owned)).toBe("hide");
  expect(appointmentAccess(omar, owned)).toBe("deny");
  expect(appointmentAccess(dana, ownerless)).toBe("hide");
});

it("limits schedule views and catalog administration by role", () => {
  expect(canViewSchedule(noa, "noa")).toBe(true);
  expect(canViewSchedule(noa, "omar")).toBe(false);
  expect(canViewSchedule(dana, "noa")).toBe(false);
  expect(canViewSchedule(admin, "omar")).toBe(true);
  expect(canAdminister(admin)).toBe(true);
  expect(canAdminister(noa)).toBe(false);
  expect(canAdminister(dana)).toBe(false);
});
