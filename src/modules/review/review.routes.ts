import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import {
  createOrUpdateReview,
  deleteReview,
  getProductReviews,
} from "./controllers";

export const reviewRouter = Router();

reviewRouter.get("/products/:id/reviews", getProductReviews);
reviewRouter.post("/products/:id/reviews", requireAuth, createOrUpdateReview);
reviewRouter.delete("/reviews/:id", requireAuth, deleteReview);
