import type { NextFunction, Request, Response } from "express";
import {
  clearCart as clearCartService,
  getCartItems,
} from "../cart.service";

export const getMyCart = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cartSessionId =
      (req.headers["x-cart-session-id"] as string) || null;

    if (!cartSessionId) {
      return res.status(200).json({ data: [] });
    }

    const items = await getCartItems(cartSessionId);

    return res.status(200).json({ data: items });
  } catch (error) {
    next(error);
  }
};

export const clearCart = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cartSessionId =
      (req.headers["x-cart-session-id"] as string) || null;

    if (!cartSessionId) {
      return res.status(200).json({ message: "Cart is empty" });
    }

    const finalized = req.headers["x-cart-finalized"] === "true";
    const cleared = await clearCartService(cartSessionId, {
      releaseInventory: !finalized,
    });
    if (!cleared) {
      return res.status(200).json({ message: "Cart is empty" });
    }

    res.clearCookie("x-cart-session-id");
    return res.status(200).json({ message: "Cart cleared" });
  } catch (error) {
    next(error);
  }
};
