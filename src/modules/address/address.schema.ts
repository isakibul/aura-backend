import { z } from "zod";

export const AddressCreateSchema = z.object({
  label: z.string().trim().min(1).max(40).default("Home"),
  recipientName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(5).max(40),
  street: z.string().trim().min(4).max(300),
  city: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().max(20).optional().nullable(),
  country: z.string().trim().min(2).max(80).default("Bangladesh"),
  isDefault: z.boolean().optional().default(false),
});

export const AddressUpdateSchema = AddressCreateSchema.partial();

export type AddressCreateInput = z.infer<typeof AddressCreateSchema>;
export type AddressUpdateInput = z.infer<typeof AddressUpdateSchema>;
