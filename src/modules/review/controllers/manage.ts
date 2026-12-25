import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import { ReviewUpsertSchema } from "../review.schema";
import {
  checkReviewEligibility,
  deleteReviewRecord,
  listProductReviews,
  upsertProductReview,
} from "../review.service";

export const getReviewEligibility = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const result = await checkReviewEligibility(req.params.id, user.id);
    if (!result) return res.status(404).json({ message: "Product not found" });
    return res.json(result);
  } catch (err) {
    next(err);
  }
};

export const getProductReviews = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await listProductReviews(req.params.id);
    if (!result) return res.status(404).json({ message: "Product not found" });
    return res.json(result);
  } catch (err) {
    next(err);
  }
};

export const createOrUpdateReview = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const parsed = ReviewUpsertSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ errors: parsed.error.message });

    const result = await upsertProductReview(req.params.id, user, parsed.data);
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Product not found" });
    }
    if (result.status === "not_purchased") {
      return res.status(403).json({
        message: "Only customers who purchased this product can leave a review",
      });
    }

    return res.status(201).json(result.review);
  } catch (err) {
    next(err);
  }
};

export const deleteReview = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const result = await deleteReviewRecord(req.params.id, user);
    if (result.status === "not_found") return res.status(404).json({ message: "Review not found" });
    if (result.status === "forbidden") return res.status(403).json({ message: "Forbidden" });

    return res.json({ message: "Review deleted" });
  } catch (err) {
    next(err);
  }
};
