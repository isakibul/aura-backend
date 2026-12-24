import { z } from "zod";

export const OrderSchema = z.object({
  cartSessionId: z.string().min(1),
  shippingName: z.string().trim().min(1).max(120).optional(),
  shippingPhone: z.string().trim().min(1).max(40).optional(),
  shippingAddress: z.string().trim().min(1).max(500).optional(),
  paymentMethod: z.enum(["COD"]).optional().default("COD"),
  couponCode: z.string().trim().min(1).max(40).optional(),
});

export const OrderQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const OrderCancelSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const OrderStatusUpdateSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]),
  trackingNumber: z.string().trim().max(120).optional().nullable(),
  carrier: z.string().trim().max(80).optional().nullable(),
});

export type OrderInput = z.infer<typeof OrderSchema>;
