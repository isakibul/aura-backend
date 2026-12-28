import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser, isAdminViewer } from "@/lib/auth";
import { InventoryDetailsQuerySchema } from "../inventory.schema";
import {
  getInventoryQuantity,
  getInventoryWithHistory,
} from "../inventory.service";

export const getInventoryById = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdminViewer(user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const inventory = await getInventoryQuantity(req.params.id);
    if (!inventory) {
      return res.status(404).json({ message: "Inventory not found" });
    }

    return res.status(200).json(inventory);
  } catch (error) {
    next(error);
  }
};

export const getInventoryDetails = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdminViewer(user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedQuery = InventoryDetailsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(400).json({ error: parsedQuery.error.message });
    }

    const inventory = await getInventoryWithHistory(
      req.params.id,
      parsedQuery.data.historyLimit,
    );
    if (!inventory) {
      return res.status(404).json({ message: "Inventory not found" });
    }

    return res.status(200).json(inventory);
  } catch (error) {
    next(error);
  }
};
