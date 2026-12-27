import { z } from "zod";

export const sessionSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  expiresAt: z.number().finite(),
});

export type Session = z.infer<typeof sessionSchema>;
