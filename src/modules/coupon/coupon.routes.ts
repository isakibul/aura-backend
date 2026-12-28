import { Router } from "express";
import { requireAdmin, requireAdminViewer, requireAuth } from "@/middlewares/auth";
import { createRateLimiter } from "@/middlewares/rateLimit";
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  updateCoupon,
  validateCoupon,
} from "./controllers";

const couponValidateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  keyPrefix: "coupon-validate",
});

export const couponRouter = Router();

couponRouter.post("/coupons/validate", couponValidateLimiter, validateCoupon);
couponRouter.get("/coupons", requireAuth, requireAdminViewer, getCoupons);
couponRouter.post("/coupons", requireAuth, requireAdmin, createCoupon);
couponRouter.put("/coupons/:id", requireAuth, requireAdmin, updateCoupon);
couponRouter.delete("/coupons/:id", requireAuth, requireAdmin, deleteCoupon);
