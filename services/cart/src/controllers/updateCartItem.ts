import { isInventoryClientError } from "@/clients/inventory.client";
import { CartItemUpdateSchema } from "@/schemas";
import { updateCartItemQuantity } from "@/services";
import { NextFunction, Request, Response } from "express";

const updateCartItem = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const cartSessionId = req.headers["x-cart-session-id"] as string | undefined;
    if (!cartSessionId) {
      return res.status(400).json({ message: "Cart session ID is required" });
    }

    const parsedBody = CartItemUpdateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const result = await updateCartItemQuantity(
      cartSessionId,
      String(req.params.productId),
      parsedBody.data.quantity,
    );

    if (result.status === "not_found") {
      return res.status(404).json({ message: "Cart item not found" });
    }

    if (result.status === "conflict") {
      return res.status(409).json({ message: result.message });
    }

    return res.status(200).json({ message: result.message });
  } catch (error) {
    if (isInventoryClientError(error)) {
      return res.status(error.response?.status || 502).json({
        message:
          (error.response?.data as { message?: string } | undefined)?.message ||
          "Failed to update inventory",
      });
    }

    next(error);
  }
};

export default updateCartItem;
