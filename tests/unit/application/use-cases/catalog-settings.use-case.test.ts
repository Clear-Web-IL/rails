import { expect, it } from "vitest";
import { createServiceUseCase } from "@/src/application/use-cases/services/create-service.use-case";
import { deleteServiceUseCase } from "@/src/application/use-cases/services/delete-service.use-case";
import { getServiceUseCase } from "@/src/application/use-cases/services/get-service.use-case";
import { updateServiceUseCase } from "@/src/application/use-cases/services/update-service.use-case";
import { getSettingsUseCase } from "@/src/application/use-cases/settings/get-settings.use-case";
import { updateSettingsUseCase } from "@/src/application/use-cases/settings/update-settings.use-case";
import { createWorkerUseCase } from "@/src/application/use-cases/workers/create-worker.use-case";
import { deleteWorkerUseCase } from "@/src/application/use-cases/workers/delete-worker.use-case";
import { getWorkerUseCase } from "@/src/application/use-cases/workers/get-worker.use-case";
import { replaceWorkerHoursUseCase } from "@/src/application/use-cases/workers/replace-worker-hours.use-case";
import { updateWorkerUseCase } from "@/src/application/use-cases/workers/update-worker.use-case";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
} from "@/src/entities/errors/common";
import type { Principal } from "@/src/entities/models/principal";
import { AccountsRepositoryMock } from "@/src/infrastructure/repositories/accounts.repository.mock";
import { AppointmentsRepositoryMock } from "@/src/infrastructure/repositories/appointments.repository.mock";
import { ServicesRepositoryMock } from "@/src/infrastructure/repositories/services.repository.mock";
import { SettingsRepositoryMock } from "@/src/infrastructure/repositories/settings.repository.mock";
import { WorkersRepositoryMock } from "@/src/infrastructure/repositories/workers.repository.mock";

const admin: Principal = {
  id: "admin",
  roles: ["administrator"],
  workerIds: [],
  guest: false,
};

const customer: Principal = {
  id: "dana",
  roles: ["customer"],
  workerIds: [],
  guest: false,
};

it("reads and writes catalog records for an administrator", async () => {
  const services = new ServicesRepositoryMock();
  const workers = new WorkersRepositoryMock();
  const accounts = new AccountsRepositoryMock([
    {
      id: "account-dana",
      email: "dana@example.test",
      phone: "",
      displayName: "Dana",
      passwordHash: "hashed:password1",
      guest: false,
      roles: ["worker"],
      createdAt: Date.parse("2027-01-01T00:00:00.000Z"),
    },
  ]);
  const appointments = new AppointmentsRepositoryMock();

  expect((await getServiceUseCase(services)("cut")).durationMinutes).toBe(30);
  expect((await getWorkerUseCase(workers)("noa")).accountId).toBe("account-noa");

  const created = await createServiceUseCase(services)(admin, {
    names: { en: "Color", he: "צבע" },
    durationMinutes: 60,
    price: 200,
    image: "",
    description: "",
  });
  expect(
    (await updateServiceUseCase(services)(admin, created.id, { price: 220 }))
      .price,
  ).toBe(220);
  await deleteServiceUseCase(services, workers, appointments)(admin, created.id);
  await expect(getServiceUseCase(services)(created.id)).rejects.toBeInstanceOf(
    NotFoundError,
  );
  await expect(
    deleteServiceUseCase(services, workers, appointments)(admin, "cut"),
  ).rejects.toBeInstanceOf(ConflictError);

  const worker = await createWorkerUseCase(workers, accounts, services)(admin, {
    accountId: "account-dana",
    serviceIds: ["cut"],
    names: { en: "Dana", he: "דנה" },
    phone: "",
    image: "",
    bio: "",
  });
  expect(
    (
      await updateWorkerUseCase(workers, accounts, services)(admin, worker.id, {
        bio: "Colorist",
      })
    ).bio,
  ).toBe("Colorist");
  expect(
    (
      await replaceWorkerHoursUseCase(workers)(admin, worker.id, [
        { weekday: 1, startMinute: 600, endMinute: 720 },
      ])
    ).hours,
  ).toHaveLength(1);
  await deleteWorkerUseCase(workers)(admin, worker.id);
});

it("rejects catalog writes from a customer", async () => {
  await expect(
    createServiceUseCase(new ServicesRepositoryMock())(customer, {
      names: { en: "Color", he: "" },
      durationMinutes: 60,
      price: 200,
      image: "",
      description: "",
    }),
  ).rejects.toBeInstanceOf(AuthorizationError);
});

it("reads and updates settings", async () => {
  const settings = new SettingsRepositoryMock();
  expect((await getSettingsUseCase(settings)()).timeZone).toBe("Asia/Jerusalem");
  expect(
    (await updateSettingsUseCase(settings)(admin, { bookingEnabled: false }))
      .bookingEnabled,
  ).toBe(false);
});
