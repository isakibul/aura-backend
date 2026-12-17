import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import {
  InventoryCreateDTOSchema,
  InventoryUpdateDTOSchema,
} from "../inventory.schema";
import {
  createInventoryRecord,
  updateInventoryQuantity,
} from "../inventory.service";

export const createInventory = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdmin(user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedBody = InventoryCreateDTOSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const result = await createInventoryRecord(parsedBody.data);
    if (result.status === "conflict") {
      return res.status(409).json({ message: result.message });
    }

    return res
      .status(result.status === "created" ? 201 : 200)
      .json(result.inventory);
  } catch (error) {
    next(error);
  }
};

export const updateInventory = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    if (!isAdmin(user)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    const parsedBody = InventoryUpdateDTOSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ error: parsedBody.error.message });
    }

    const result = await updateInventoryQuantity(
      req.params.id,
      parsedBody.data,
    );
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Inventory not found" });
    }
    if (result.status === "insufficient") {
      return res.status(400).json({ message: "Insufficient inventory" });
    }

    return res.status(200).json(result.inventory);
  } catch (error) {
    next(error);
  }
};
