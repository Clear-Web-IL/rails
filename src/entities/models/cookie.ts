import { z } from "zod";

export const cookieSchema = z.object({
  name: z.string().min(1),
  value: z.string().min(1),
  attributes: z
    .object({
      secure: z.boolean().optional(),
      path: z.string().optional(),
      domain: z.string().optional(),
      sameSite: z.enum(["lax", "strict", "none"]).optional(),
      httpOnly: z.boolean().optional(),
      maxAge: z.number().int().nonnegative().optional(),
      expires: z.date().optional(),
    })
    .optional(),
});

export type Cookie = z.infer<typeof cookieSchema>;
