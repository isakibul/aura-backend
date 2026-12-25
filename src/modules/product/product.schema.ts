import { Status } from "@prisma/client";
import { z } from "zod";

const SafeImageUrlSchema = z
  .string()
  .trim()
  .min(1)
  .max(2000)
  .refine(
    (val) => /^(\/(?!\/)|https?:\/\/)/i.test(val),
    "Image URL must be an http(s) URL or a root-relative path",
  );

const ProductBaseSchema = z.object({
  sku: z.string().trim().min(3).max(10).toUpperCase(),
  slug: z.string().trim().min(2).max(200).optional().nullable(),
  name: z.string().trim().min(3).max(255),
  brand: z.string().trim().max(120).optional().nullable(),
  description: z.string().max(1000).optional(),
  imageUrl: SafeImageUrlSchema.optional().nullable(),
  images: z.array(SafeImageUrlSchema).max(10).optional(),
  price: z.number().nonnegative(),
  compareAtPrice: z.number().nonnegative().optional().nullable(),
  categoryId: z.string().trim().min(1).optional().nullable(),
  status: z.nativeEnum(Status),
});

export const ProductCreateDTOSchema = ProductBaseSchema.extend({
  price: z.number().nonnegative().optional().default(0),
  status: z.nativeEnum(Status).optional().default(Status.DRAFT),
}).strict();

export const ProductUpdateDTOSchema = ProductBaseSchema.omit({
  sku: true,
})
  .partial()
  .strict();

export const ProductQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  status: z.nativeEnum(Status).optional(),
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  inStock: z
    .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
    .transform((v) => v === true || v === "true" || v === "1")
    .optional(),
  sort: z
    .enum(["newest", "price_asc", "price_desc", "rating"])
    .optional()
    .default("newest"),
});

export const UploadImageSchema = z.object({
  contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]),
  dataBase64: z.string().min(1),
});

export type ProductCreateInput = z.infer<typeof ProductCreateDTOSchema>;
export type ProductUpdateInput = z.infer<typeof ProductUpdateDTOSchema>;
export type ProductQueryInput = z.infer<typeof ProductQuerySchema>;
