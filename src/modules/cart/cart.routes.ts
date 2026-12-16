import { Router, type NextFunction, type Request, type Response } from "express";
import { HttpError } from "@/errors/httpError";
import { CartItemSchema, CartItemUpdateSchema } from "./cart.schema";
import {
  addCartItem,
  clearCart as clearCartService,
  ensureCartSession,
  getCartItems,
  removeCartItem as removeCartItemService,
  updateCartItemQuantity,
} from "./cart.service";

const addToCart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsedBody = CartItemSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ errors: parsedBody.error.message });
    }

    const requestedSessionId =
      (req.headers["x-cart-session-id"] as string) || null;
    const { cartSessionId, created } =
      await ensureCartSession(requestedSessionId);

    if (created) {
      res.setHeader("x-cart-session-id", cartSessionId);
    }

    const result = await addCartItem(cartSessionId, parsedBody.data);
    if (result.status === "conflict") {
      return res.status(409).json({ message: result.message });
    }

    return res.status(200).json({
      message: result.message,
      cartSessionId,
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    next(error);
  }
};

const getMyCart = async (req: Request, res: Response, next: NextFunction) => {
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

const updateCartItem = async (
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cartSessionId =
      (req.headers["x-cart-session-id"] as string) || null;
    if (!cartSessionId) {
      return res.status(404).json({ message: "Cart not found" });
    }

    const parsedBody = CartItemUpdateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ errors: parsedBody.error.message });
    }

    const result = await updateCartItemQuantity(
      cartSessionId,
      req.params.productId,
      parsedBody.data.quantity,
    );

    if (result.status === "not_found") {
      return res.status(404).json({ message: "Cart item not found" });
    }

    if (result.status === "conflict") {
      return res.status(409).json({ message: result.message });
    }

    return res.status(200).json({
      message: result.message,
      cartSessionId,
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    next(error);
  }
};

const removeCartItem = async (
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cartSessionId =
      (req.headers["x-cart-session-id"] as string) || null;
    if (!cartSessionId) {
      return res.status(404).json({ message: "Cart not found" });
    }

    const result = await removeCartItemService(
      cartSessionId,
      req.params.productId,
    );

    if (result.status === "not_found") {
      return res.status(404).json({ message: "Cart item not found" });
    }

    return res.status(200).json({
      message: "Item removed from cart",
      cartSessionId,
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.statusCode).json({ message: error.message });
    }
    next(error);
  }
};

const clearCart = async (req: Request, res: Response, next: NextFunction) => {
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

export const cartRouter = Router();

cartRouter.post("/cart/add-to-cart", addToCart);
cartRouter.get("/cart/me", getMyCart);
cartRouter.patch("/cart/items/:productId", updateCartItem);
cartRouter.delete("/cart/items/:productId", removeCartItem);
cartRouter.delete("/cart", clearCart);
cartRouter.get("/cart/clear", clearCart);
