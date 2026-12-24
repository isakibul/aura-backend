import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  listUserWishlist,
  removeWishlistProduct,
  toggleWishlistProduct,
} from "../wishlist.service";

export const getWishlist = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const data = await listUserWishlist(user.id);
    return res.json({ data });
  } catch (err) {
    next(err);
  }
};

export const toggleWishlist = async (
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    const result = await toggleWishlistProduct(user.id, req.params.productId);
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.json({ wishlisted: result.wishlisted });
  } catch (err) {
    next(err);
  }
};

export const deleteWishlistItem = async (
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });

    await removeWishlistProduct(user.id, req.params.productId);
    return res.json({ message: "Removed from wishlist" });
  } catch (err) {
    next(err);
  }
};
