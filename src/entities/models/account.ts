import { z } from "zod";

export const roleSchema = z.enum(["customer", "worker", "administrator"]);

export type Role = z.infer<typeof roleSchema>;

export function isCustomerOnly(roles: readonly Role[]): boolean {
  return roles.length === 1 && roles[0] === "customer";
}

export const passwordSchema = z.string().min(8).max(128);

const emailValueSchema = z
  .string()
  .trim()
  .toLowerCase()
  .refine(
    (value) => value.length === 0 || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    { message: "Email is invalid" },
  );

const phoneValueSchema = z
  .string()
  .trim()
  .refine((value) => value.length === 0 || /^\d{9,15}$/.test(value), {
    message: "Phone is invalid",
  });

export const accountFieldsSchema = z.object({
  id: z.string().min(1),
  email: emailValueSchema,
  phone: phoneValueSchema,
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
  })
  .refine((account) => !account.guest || isCustomerOnly(account.roles), {
    path: ["roles"],
    message: "Guests can only have the customer role",
  });

export type Account = z.infer<typeof accountSchema>;

export const accountProfileSchema = accountFieldsSchema.omit({ passwordHash: true });

export type AccountProfile = z.infer<typeof accountProfileSchema>;

export function canBeWorker(account: Pick<Account, "guest" | "roles">): boolean {
  return !account.guest && account.roles.includes("worker");
}

function exactlyOneIdentifier(contact: { email: string; phone: string }) {
  return (contact.email.length > 0) !== (contact.phone.length > 0);
}

export const createAccountSchema = z
  .object({
    email: emailValueSchema,
    phone: phoneValueSchema,
    displayName: z.string().min(1).max(80),
    password: passwordSchema,
  })
  .refine(exactlyOneIdentifier, {
    message: "Provide either an email or a phone",
  });

export type CreateAccount = z.infer<typeof createAccountSchema>;

export const createGuestAccountSchema = z
  .object({
    email: emailValueSchema,
    phone: phoneValueSchema,
    displayName: z.string().min(1).max(80),
  })
  .refine(exactlyOneIdentifier, {
    message: "Provide either an email or a phone",
  });

export type CreateGuestAccount = z.infer<typeof createGuestAccountSchema>;

export const signInAccountSchema = z
  .object({
    email: emailValueSchema,
    phone: phoneValueSchema,
    password: z.string().min(1),
  })
  .refine(exactlyOneIdentifier, {
    message: "Provide either an email or a phone",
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

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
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
