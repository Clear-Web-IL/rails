import { z } from "zod";

export const roleSchema = z.enum(["customer", "worker", "administrator"]);

export type Role = z.infer<typeof roleSchema>;

export const principalSchema = z.object({
  id: z.string().min(1),
  role: roleSchema,
  workerIds: z.array(z.string().min(1)),
  guest: z.boolean(),
});

export type Principal = z.infer<typeof principalSchema>;

export function isGuest(principal: Principal): boolean {
  return principal.guest;
}

export function canAdminister(principal: Principal): boolean {
  return principal.role === "administrator";
}
