import { Router } from "express";
import { requireAdminViewer, requireAuth } from "@/middlewares/auth";
import {
  cancelOrder,
  checkout,
  exportOrders,
  getAnalytics,
  getOrderById,
  getOrders,
  updateOrderStatus,
} from "./controllers";

export const orderRouter = Router();

orderRouter.post("/orders/checkout", requireAuth, checkout);
orderRouter.get("/orders/analytics", requireAuth, requireAdminViewer, getAnalytics);
orderRouter.get("/orders/export", requireAuth, requireAdminViewer, exportOrders);
orderRouter.patch("/orders/:id/cancel", requireAuth, cancelOrder);
orderRouter.patch("/orders/:id/status", requireAuth, updateOrderStatus);
orderRouter.get("/orders/:id", requireAuth, getOrderById);
orderRouter.get("/orders", requireAuth, getOrders);
