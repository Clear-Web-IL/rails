import { z } from "zod";

export const sessionSchema = z.object({
  id: z.string().min(1),
  accountId: z.string().min(1),
  expiresAt: z.number().finite(),
});

export type Session = z.infer<typeof sessionSchema>;

export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
