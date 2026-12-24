import { Router } from "express";
import { requireAdmin, requireAuth } from "@/middlewares/auth";
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  updateCoupon,
  validateCoupon,
} from "./controllers";

export const couponRouter = Router();

couponRouter.post("/coupons/validate", validateCoupon);
couponRouter.get("/coupons", requireAuth, requireAdmin, getCoupons);
couponRouter.post("/coupons", requireAuth, requireAdmin, createCoupon);
couponRouter.put("/coupons/:id", requireAuth, requireAdmin, updateCoupon);
couponRouter.delete("/coupons/:id", requireAuth, requireAdmin, deleteCoupon);
