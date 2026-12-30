import { z } from "zod";

import {
  canBeWorker,
  isCustomerOnly,
  roleSchema,
  type Account,
} from "@/src/entities/models/account";
import type { Appointment } from "@/src/entities/models/appointment";
import type { Worker } from "@/src/entities/models/worker";

export { roleSchema, type Role } from "@/src/entities/models/account";

export const principalSchema = z
  .object({
    id: z.string().min(1),
    roles: z.array(roleSchema).min(1),
    workerIds: z.array(z.string().min(1)),
    guest: z.boolean(),
  })
  .refine(
    (principal) =>
      !principal.guest ||
      (isCustomerOnly(principal.roles) && principal.workerIds.length === 0),
    { message: "Guests cannot have staff permissions" },
  );

export type Principal = z.infer<typeof principalSchema>;

export function isGuest(principal: Principal): boolean {
  return principal.guest;
}

export function canAdminister(principal: Principal): boolean {
  return !principal.guest && principal.roles.includes("administrator");
}

export function principalFromAccount(
  account: Account,
  workers: Worker[],
): Principal {
  return {
    id: account.id,
    roles: account.guest ? ["customer"] : account.roles,
    workerIds: canBeWorker(account)
      ? workers
          .filter((worker) => worker.accountId === account.id)
          .map((worker) => worker.id)
      : [],
    guest: account.guest,
  };
}

export function canManageAppointment(
  principal: Principal,
  appointment: Appointment,
): boolean {
  return (
    canAdminister(principal) ||
    appointment.ownerId === principal.id ||
    (canBeWorker(principal) && principal.workerIds.includes(appointment.workerId))
  );
}
