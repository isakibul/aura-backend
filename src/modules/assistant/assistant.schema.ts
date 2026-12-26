import { z } from "zod";

export const AssistantHistoryMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(2000),
});

export const PendingCheckoutItemSchema = z.object({
  productId: z.string(),
  name: z.string(),
  quantity: z.number().int().positive(),
  price: z.number().nonnegative(),
  total: z.number().nonnegative(),
});

export const PendingCheckoutSchema = z.object({
  cartSessionId: z.string().min(1),
  shippingName: z.string().min(1),
  shippingPhone: z.string().min(1),
  shippingAddress: z.string().min(1),
  couponCode: z.string().optional().nullable(),
  subtotal: z.number().nonnegative(),
  discount: z.number().nonnegative(),
  shippingFee: z.number().nonnegative(),
  grandTotal: z.number().nonnegative(),
  paymentMethod: z.enum(["COD"]).default("COD"),
  items: z.array(PendingCheckoutItemSchema),
});

export const AssistantChatSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  history: z.array(AssistantHistoryMessageSchema).max(20).optional().default([]),
  cartSessionId: z.string().trim().optional().nullable(),
  currentPath: z.string().trim().max(300).optional().nullable(),
  language: z.enum(["en-US", "bn-BD"]).optional().default("en-US"),
  pendingCheckout: PendingCheckoutSchema.optional().nullable(),
  confirmOrder: z.boolean().optional().default(false),
});

export const AssistantTranscribeSchema = z.object({
  audioBase64: z.string().min(16).max(6_000_000),
  mimeType: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .refine((v) => v.startsWith("audio/"), "Invalid audio MIME type"),
  language: z.enum(["en-US", "bn-BD"]).optional().default("en-US"),
});

export const AssistantTtsSchema = z.object({
  text: z.string().trim().min(1).max(600),
  language: z.enum(["en-US", "bn-BD"]).optional().default("en-US"),
});

export type AssistantChatInput = z.infer<typeof AssistantChatSchema>;
export type PendingCheckout = z.infer<typeof PendingCheckoutSchema>;
export type AssistantTranscribeInput = z.infer<typeof AssistantTranscribeSchema>;
export type AssistantTtsInput = z.infer<typeof AssistantTtsSchema>;
