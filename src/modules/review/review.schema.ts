import { z } from "zod";

export const ReviewUpsertSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().nullable(),
  comment: z.string().trim().max(2000).optional().nullable(),
});

export type ReviewUpsertInput = z.infer<typeof ReviewUpsertSchema>;
