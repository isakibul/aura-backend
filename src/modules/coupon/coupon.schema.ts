import { CouponType } from "@prisma/client";
import { z } from "zod";

export const CouponCreateSchema = z.object({
  code: z.string().trim().min(3).max(40).toUpperCase(),
  description: z.string().trim().max(300).optional().nullable(),
  discountType: z.nativeEnum(CouponType).default(CouponType.PERCENTAGE),
  discountValue: z.number().positive(),
  minOrderAmount: z.number().nonnegative().optional().default(0),
  maxDiscount: z.number().positive().optional().nullable(),
  usageLimit: z.number().int().positive().optional().nullable(),
  active: z.boolean().optional().default(true),
  expiresAt: z.string().datetime().optional().nullable(),
});

export const CouponUpdateSchema = CouponCreateSchema.omit({ code: true }).partial();

export const CouponValidateSchema = z.object({
  code: z.string().trim().min(1).max(40).toUpperCase(),
  subtotal: z.number().nonnegative(),
});

export type CouponCreateInput = z.infer<typeof CouponCreateSchema>;
export type CouponUpdateInput = z.infer<typeof CouponUpdateSchema>;
