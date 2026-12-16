import { z } from "zod";

export const CartItemSchema = z.object({
  productId: z.string().min(1),
  inventoryId: z.string().min(1),
  quantity: z.number().int().nonnegative(),
});

export const CartItemUpdateSchema = z.object({
  quantity: z.number().int().nonnegative(),
});
