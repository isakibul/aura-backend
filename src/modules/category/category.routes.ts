import { Router } from "express";
import { requireAdmin, requireAuth } from "@/middlewares/auth";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "./controllers";

export const categoryRouter = Router();

categoryRouter.get("/categories", getCategories);
categoryRouter.post("/categories", requireAuth, requireAdmin, createCategory);
categoryRouter.put("/categories/:id", requireAuth, requireAdmin, updateCategory);
categoryRouter.delete("/categories/:id", requireAuth, requireAdmin, deleteCategory);
