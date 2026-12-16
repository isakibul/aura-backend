import { Router, type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { requireAuth } from "@/middlewares/auth";
import {
  InventoryCreateDTOSchema,
  InventoryDetailsQuerySchema,
  InventoryUpdateDTOSchema,
} from "./inventory.schema";
import {
  createInventoryRecord,
  getInventoryQuantity,
  getInventoryWithHistory,
  updateInventoryQuantity,
} from "./inventory.service";

const createInventory = async (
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

const getInventoryById = async (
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

    const inventory = await getInventoryQuantity(req.params.id);
    if (!inventory) {
      return res.status(404).json({ message: "Inventory not found" });
    }

    return res.status(200).json(inventory);
  } catch (error) {
    next(error);
  }
};

const getInventoryDetails = async (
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

const updateInventory = async (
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

export const inventoryRouter = Router();

inventoryRouter.post("/inventories", requireAuth, createInventory);
inventoryRouter.get("/inventories/:id/details", requireAuth, getInventoryDetails);
inventoryRouter.get("/inventories/:id", requireAuth, getInventoryById);
inventoryRouter.put("/inventories/:id", requireAuth, updateInventory);
