import { Router } from "express";
import { createRateLimiter } from "@/middlewares/rateLimit";
import {
  addToCart,
  clearCart,
  getMyCart,
  removeCartItem,
  updateCartItem,
} from "./controllers";

const cartMutationLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 40,
  keyPrefix: "cart-mutation",
});

export const cartRouter = Router();

cartRouter.post("/cart/add-to-cart", cartMutationLimiter, addToCart);
cartRouter.get("/cart/me", getMyCart);
cartRouter.patch("/cart/items/:productId", cartMutationLimiter, updateCartItem);
cartRouter.delete("/cart/items/:productId", removeCartItem);
cartRouter.delete("/cart", clearCart);
