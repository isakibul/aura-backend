import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import { deleteWishlistItem, getWishlist, toggleWishlist } from "./controllers";

export const wishlistRouter = Router();

wishlistRouter.get("/wishlist", requireAuth, getWishlist);
wishlistRouter.post("/wishlist/:productId", requireAuth, toggleWishlist);
wishlistRouter.delete("/wishlist/:productId", requireAuth, deleteWishlistItem);
