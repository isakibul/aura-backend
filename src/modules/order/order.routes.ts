import { Router, type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import { requireAuth } from "@/middlewares/auth";
import {
  OrderQuerySchema,
  OrderSchema,
  OrderStatusUpdateSchema,
} from "./order.schema";
import { checkoutCart } from "./services/checkout.service";
import {
  cancelOrderById,
  getAuthorizedOrderById,
  listOrders,
  updateOrderStatusById,
} from "./services/order.service";

const checkout = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsedBody = OrderSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ errors: parsedBody.error.message });
    }

    const {
      cartSessionId,
      shippingName,
      shippingPhone,
      shippingAddress,
      paymentMethod,
    } = parsedBody.data;
    const hasShipping = Boolean(
      shippingName || shippingPhone || shippingAddress,
    );
    const result = hasShipping
      ? await checkoutCart(cartSessionId, user, {
          shippingName,
          shippingPhone,
          shippingAddress,
          paymentMethod,
        })
      : await checkoutCart(cartSessionId, user);

    if (result.status === "forbidden") {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (result.status === "empty_cart") {
      return res.status(400).json({ message: "Cart is empty" });
    }

    return res
      .status(result.status === "created" ? 201 : 200)
      .json(result.order);
  } catch (error) {
    next(error);
  }
};

const getOrders = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsedQuery = OrderQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(400).json({ errors: parsedQuery.error.message });
    }

    const { orders, meta } = await listOrders({
      user,
      ...parsedQuery.data,
    });

    return res.status(200).json({
      data: orders,
      meta,
    });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const result = await getAuthorizedOrderById(String(req.params.id), user);
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Order not found" });
    }
    if (result.status === "forbidden") {
      return res.status(403).json({ message: "Forbidden" });
    }

    return res.status(200).json(result.order);
  } catch (error) {
    next(error);
  }
};

const cancelOrder = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const result = await cancelOrderById(String(req.params.id), user);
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

const updateOrderStatus = async (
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
    );
    if (result.status === "forbidden") {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Order not found" });
    }

    return res.status(200).json(result.order);
  } catch (error) {
    next(error);
  }
};

export const orderRouter = Router();

orderRouter.post("/orders/checkout", requireAuth, checkout);
orderRouter.patch("/orders/:id/cancel", requireAuth, cancelOrder);
orderRouter.patch("/orders/:id/status", requireAuth, updateOrderStatus);
orderRouter.get("/orders/:id", requireAuth, getOrderById);
orderRouter.get("/orders", requireAuth, getOrders);
