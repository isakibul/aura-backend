import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import { OrderCancelSchema, OrderStatusUpdateSchema } from "../order.schema";
import { cancelOrderById, updateOrderStatusById } from "../order.service";

export const cancelOrder = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsed = OrderCancelSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({ errors: parsed.error.message });
    }
    const reason = parsed.data.reason;

    const result = await cancelOrderById(String(req.params.id), user, reason);
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Order not found" });
    }
    if (result.status === "forbidden") {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (result.status === "invalid_state") {
      return res.status(400).json({ message: result.message });
    }

    return res.status(200).json(result.order);
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsedBody = OrderStatusUpdateSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ errors: parsedBody.error.message });
    }

    const result = await updateOrderStatusById(
      String(req.params.id),
      parsedBody.data.status,
      user,
      {
        trackingNumber: parsedBody.data.trackingNumber,
        carrier: parsedBody.data.carrier,
      },
    );
    if (result.status === "forbidden") {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Order not found" });
    }
    if (result.status === "invalid_state") {
      return res.status(400).json({ message: result.message });
    }

    return res.status(200).json(result.order);
  } catch (error) {
    next(error);
  }
};
