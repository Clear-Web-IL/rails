import { z } from "zod";

export const serviceNamesSchema = z.object({
  en: z.string().min(1),
  he: z.string(),
});

export type ServiceNames = z.infer<typeof serviceNamesSchema>;

export const serviceSchema = z.object({
  id: z.string().min(1),
  names: serviceNamesSchema,
  durationMinutes: z.number().int().positive(),
  price: z.number().nonnegative().max(1_000_000),
  image: z.string(),
  description: z.string().max(500),
});

export type Service = z.infer<typeof serviceSchema>;

export const createServiceSchema = serviceSchema.omit({ id: true });

export type CreateService = z.infer<typeof createServiceSchema>;

export const updateServiceSchema = createServiceSchema
  .partial()
  .refine((update) => Object.keys(update).length > 0);

export type UpdateService = z.infer<typeof updateServiceSchema>;
