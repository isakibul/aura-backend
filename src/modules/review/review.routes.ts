import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import {
  createOrUpdateReview,
  deleteReview,
  getProductReviews,
  getReviewEligibility,
} from "./controllers";

export const reviewRouter = Router();

reviewRouter.get("/products/:id/reviews", getProductReviews);
reviewRouter.get(
  "/products/:id/can-review",
  requireAuth,
  getReviewEligibility,
);
reviewRouter.post("/products/:id/reviews", requireAuth, createOrUpdateReview);
reviewRouter.delete("/reviews/:id", requireAuth, deleteReview);
