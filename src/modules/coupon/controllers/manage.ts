import type { NextFunction, Request, Response } from "express";
import { recordAuditLog } from "@/lib/audit";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import {
  CouponCreateSchema,
  CouponUpdateSchema,
  CouponValidateSchema,
} from "../coupon.schema";
import {
  createCouponRecord,
  deleteCouponRecord,
  evaluateCoupon,
  listCoupons,
  updateCouponRecord,
} from "../coupon.service";

export const validateCoupon = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = CouponValidateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ errors: parsed.error.message });

    const result = await evaluateCoupon(parsed.data.code, parsed.data.subtotal);
    if (!result.valid) {
      return res.status(400).json({ valid: false, message: result.message });
    }

    return res.json(result);
  } catch (err) {
    next(err);
  }
};

export const getCoupons = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await listCoupons();
    return res.json({ data });
  } catch (err) {
    next(err);
  }
};

export const createCoupon = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    if (!isAdmin(user)) return res.status(403).json({ message: "Forbidden" });

    const parsed = CouponCreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ errors: parsed.error.message });

    const result = await createCouponRecord(parsed.data);
    if (result.status === "conflict") return res.status(409).json({ message: result.message });

    recordAuditLog({
      actor: user,
      action: "CREATE_COUPON",
      entity: "Coupon",
      entityId: result.coupon.id,
      metadata: { code: result.coupon.code },
    });

    return res.status(201).json(result.coupon);
  } catch (err) {
    next(err);
  }
};

export const updateCoupon = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    if (!isAdmin(user)) return res.status(403).json({ message: "Forbidden" });

    const parsed = CouponUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ errors: parsed.error.message });

    const result = await updateCouponRecord(req.params.id, parsed.data);
    if (result.status === "not_found") return res.status(404).json({ message: "Coupon not found" });
    if (result.status === "invalid") return res.status(400).json({ message: result.message });
    if (result.status === "conflict") return res.status(409).json({ message: result.message });

    recordAuditLog({
      actor: user,
      action: "UPDATE_COUPON",
      entity: "Coupon",
      entityId: result.coupon.id,
      metadata: { code: result.coupon.code, active: result.coupon.active },
    });

    return res.json(result.coupon);
  } catch (err) {
    next(err);
  }
};

export const deleteCoupon = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    if (!isAdmin(user)) return res.status(403).json({ message: "Forbidden" });

    const result = await deleteCouponRecord(req.params.id);
    if (result.status === "not_found") return res.status(404).json({ message: "Coupon not found" });

    recordAuditLog({
      actor: user,
      action: "DELETE_COUPON",
      entity: "Coupon",
      entityId: req.params.id,
    });

    return res.json({ message: "Coupon deleted" });
  } catch (err) {
    next(err);
  }
};
