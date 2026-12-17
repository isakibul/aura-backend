import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "@/lib/auth";
import { OrderQuerySchema } from "../order.schema";
import { getAuthorizedOrderById, listOrders } from "../order.service";

export const getOrders = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const parsedQuery = OrderQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(400).json({ errors: parsedQuery.error.message });
    }

    const { orders, meta } = await listOrders({ user, ...parsedQuery.data });

    return res.status(200).json({ data: orders, meta });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (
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
