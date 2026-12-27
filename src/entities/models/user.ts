import { z } from "zod";

export const userSchema = z.object({
  id: z.string().min(1),
  email: z.string(),
  phone: z.string(),
  displayName: z.string().min(1).max(80),
  passwordHash: z.string().min(1),
  guest: z.boolean(),
});

export type User = z.infer<typeof userSchema>;

export const createUserSchema = userSchema
  .omit({ passwordHash: true, guest: true })
  .extend({
    password: z.string().min(8).max(128),
  })
  .refine((user) => user.email.length > 0 || user.phone.length > 0, {
    message: "Email or phone is required",
  });

export type CreateUser = z.infer<typeof createUserSchema>;

export const updateUserSchema = userSchema
  .pick({ displayName: true, phone: true, email: true })
  .partial()
  .refine(
    (update) =>
      update.displayName !== undefined ||
      update.phone !== undefined ||
      update.email !== undefined,
  );

export type UpdateUser = z.infer<typeof updateUserSchema>;
