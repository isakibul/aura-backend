import { Router } from "express";
import {
  addToCart,
  clearCart,
  getMyCart,
  removeCartItem,
  updateCartItem,
} from "./controllers";

export const cartRouter = Router();

cartRouter.post("/cart/add-to-cart", addToCart);
cartRouter.get("/cart/me", getMyCart);
cartRouter.patch("/cart/items/:productId", updateCartItem);
cartRouter.delete("/cart/items/:productId", removeCartItem);
cartRouter.delete("/cart", clearCart);
cartRouter.get("/cart/clear", clearCart);
