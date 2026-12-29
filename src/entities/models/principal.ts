import { z } from "zod";

import { roleSchema } from "@/src/entities/models/account";

export { roleSchema, type Role } from "@/src/entities/models/account";

export const principalSchema = z.object({
  id: z.string().min(1),
  roles: z.array(roleSchema).min(1),
  workerIds: z.array(z.string().min(1)),
  guest: z.boolean(),
});

export type Principal = z.infer<typeof principalSchema>;

export function isGuest(principal: Principal): boolean {
  return principal.guest;
}

export function canAdminister(principal: Principal): boolean {
  return principal.roles.includes("administrator");
}
