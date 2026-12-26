import type { NextFunction, Request, Response } from "express";
import { recordAuditLog } from "@/lib/audit";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { CategoryCreateSchema, CategoryUpdateSchema } from "../category.schema";
import {
  createCategoryRecord,
  deleteCategoryRecord,
  listCategories,
  updateCategoryRecord,
} from "../category.service";

export const getCategories = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const data = await listCategories();
    return res.json({ data });
  } catch (err) {
    next(err);
  }
};

export const createCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    if (!isAdmin(user)) return res.status(403).json({ message: "Forbidden" });

    const parsed = CategoryCreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ errors: parsed.error.message });

    const result = await createCategoryRecord(parsed.data);
    if (result.status === "conflict") return res.status(409).json({ message: result.message });

    recordAuditLog({
      actor: user,
      action: "CREATE_CATEGORY",
      entity: "Category",
      entityId: result.category.id,
      metadata: { name: result.category.name },
    });

    return res.status(201).json(result.category);
  } catch (err) {
    next(err);
  }
};

export const updateCategory = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    if (!isAdmin(user)) return res.status(403).json({ message: "Forbidden" });

    const parsed = CategoryUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ errors: parsed.error.message });

    const result = await updateCategoryRecord(req.params.id, parsed.data);
    if (result.status === "not_found") return res.status(404).json({ message: "Category not found" });
    if (result.status === "conflict") return res.status(409).json({ message: result.message });

    recordAuditLog({
      actor: user,
      action: "UPDATE_CATEGORY",
      entity: "Category",
      entityId: result.category.id,
      metadata: { name: result.category.name },
    });

    return res.json(result.category);
  } catch (err) {
    next(err);
  }
};

export const deleteCategory = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) return res.status(401).json({ message: "Unauthorized" });
    if (!isAdmin(user)) return res.status(403).json({ message: "Forbidden" });

    const reassignTo =
      typeof req.query.reassignTo === "string" && req.query.reassignTo.trim()
        ? req.query.reassignTo.trim()
        : undefined;

    const result = await deleteCategoryRecord(req.params.id, reassignTo);
    if (result.status === "not_found") return res.status(404).json({ message: "Category not found" });
    if (result.status === "invalid_reassign") {
      return res.status(400).json({ message: result.message });
    }

    recordAuditLog({
      actor: user,
      action: "DELETE_CATEGORY",
      entity: "Category",
      entityId: req.params.id,
      ...(reassignTo ? { metadata: { reassignTo } } : {}),
    });

    return res.json({
      message: result.reassignedTo
        ? `Category deleted and products moved to ${result.reassignedTo}`
        : "Category deleted",
    });
  } catch (err) {
    next(err);
  }
};
