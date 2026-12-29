import { z } from "zod";

export const roleSchema = z.enum(["customer", "worker", "administrator"]);

export type Role = z.infer<typeof roleSchema>;

export const accountFieldsSchema = z.object({
  id: z.string().min(1),
  email: z.string(),
  phone: z.string(),
  displayName: z.string().min(1).max(80),
  passwordHash: z.string().min(1).nullable(),
  guest: z.boolean(),
  roles: z.array(roleSchema).min(1),
  createdAt: z.number().finite(),
});

export const accountSchema = accountFieldsSchema
  .refine((account) => account.email.length > 0 || account.phone.length > 0, {
    message: "Email or phone is required",
  })
  .refine((account) => !account.guest || account.passwordHash === null, {
    message: "Guests cannot have a password hash",
  })
  .refine((account) => account.guest || account.passwordHash !== null, {
    message: "Registered accounts need a password hash",
  });

export type Account = z.infer<typeof accountSchema>;

export const createAccountSchema = z
  .object({
    email: z.string(),
    phone: z.string(),
    displayName: z.string().min(1).max(80),
    password: z.string().min(8).max(128),
  })
  .refine((account) => account.email.length > 0 || account.phone.length > 0, {
    message: "Email or phone is required",
  });

export type CreateAccount = z.infer<typeof createAccountSchema>;

export const createGuestAccountSchema = z
  .object({
    email: z.string(),
    phone: z.string(),
    displayName: z.string().min(1).max(80),
  })
  .refine((account) => account.email.length > 0 || account.phone.length > 0, {
    message: "Email or phone is required",
  });

export type CreateGuestAccount = z.infer<typeof createGuestAccountSchema>;

export const signInAccountSchema = z
  .object({
    email: z.string(),
    phone: z.string(),
    password: z.string().min(1),
  })
  .refine((account) => account.email.length > 0 || account.phone.length > 0, {
    message: "Email or phone is required",
  });

export type SignInAccount = z.infer<typeof signInAccountSchema>;

export function identifierFromContact(contact: {
  email: string;
  phone: string;
}): { kind: "email" | "phone"; value: string } {
  if (contact.email) {
    return { kind: "email", value: contact.email };
  }
  return { kind: "phone", value: contact.phone };
}

export const updateAccountSchema = accountFieldsSchema
  .pick({
    displayName: true,
    phone: true,
    email: true,
    roles: true,
    guest: true,
  })
  .partial()
  .refine((update) => Object.keys(update).length > 0);

export type UpdateAccount = z.infer<typeof updateAccountSchema>;
