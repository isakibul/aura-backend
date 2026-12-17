import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import {
  cancelOrder,
  checkout,
  getOrderById,
  getOrders,
  updateOrderStatus,
} from "./controllers";

export const orderRouter = Router();

orderRouter.post("/orders/checkout", requireAuth, checkout);
orderRouter.patch("/orders/:id/cancel", requireAuth, cancelOrder);
orderRouter.patch("/orders/:id/status", requireAuth, updateOrderStatus);
orderRouter.get("/orders/:id", requireAuth, getOrderById);
orderRouter.get("/orders", requireAuth, getOrders);
