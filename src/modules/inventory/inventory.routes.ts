import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import {
  createInventory,
  getInventoryById,
  getInventoryDetails,
  updateInventory,
} from "./controllers";

export const inventoryRouter = Router();

inventoryRouter.post("/inventories", requireAuth, createInventory);
inventoryRouter.get("/inventories/:id/details", requireAuth, getInventoryDetails);
inventoryRouter.get("/inventories/:id", requireAuth, getInventoryById);
inventoryRouter.put("/inventories/:id", requireAuth, updateInventory);
