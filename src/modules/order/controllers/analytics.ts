import type { NextFunction, Request, Response } from "express";
import { exportOrdersCsv, getOrderAnalytics } from "../order.service";

export const getAnalytics = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const days = Number(req.query.days) || 14;
    const data = await getOrderAnalytics(days);
    return res.json(data);
  } catch (error) {
    next(error);
  }
};

export const exportOrders = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const csv = await exportOrdersCsv();
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="velocity-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    return res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
};
