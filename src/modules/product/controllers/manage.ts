import type { NextFunction, Request, Response } from "express";
import { recordAuditLog } from "@/lib/audit";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import {
  ProductCreateDTOSchema,
  ProductUpdateDTOSchema,
} from "../product.schema";
import {
  createProductRecord,
  deleteProductRecord,
  serializeProduct,
  updateProductRecord,
} from "../product.service";

export const createProduct = async (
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

    const parsedBody = ProductCreateDTOSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({
        message: "Invalid request body",
        errors: parsedBody.error.message,
      });
    }

    const result = await createProductRecord(parsedBody.data);
    if (result.status === "conflict") {
      return res.status(409).json({ message: result.message });
    }

    recordAuditLog({
      actor: user,
      action: "CREATE_PRODUCT",
      entity: "Product",
      entityId: result.product.id,
      metadata: { sku: result.product.sku, name: result.product.name },
    });

    return res.status(201).json(serializeProduct(result.product));
  } catch (err) {
    next(err);
  }
};

export const updateProduct = async (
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

    const parsedBody = ProductUpdateDTOSchema.safeParse(req.body);
    if (!parsedBody.success) {
      return res.status(400).json({ errors: parsedBody.error.message });
    }

    const result = await updateProductRecord(req.params.id, parsedBody.data);
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Product not found" });
    }

    recordAuditLog({
      actor: user,
      action: "UPDATE_PRODUCT",
      entity: "Product",
      entityId: result.product.id,
      metadata: { sku: result.product.sku, name: result.product.name },
    });

    return res.status(200).json({ data: serializeProduct(result.product) });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const result = await deleteProductRecord(String(req.params.id), user);
    if (result.status === "forbidden") {
      return res.status(403).json({ message: "Forbidden" });
    }
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Product not found" });
    }

    recordAuditLog({
      actor: user,
      action: "DELETE_PRODUCT",
      entity: "Product",
      entityId: String(req.params.id),
    });

    return res.status(200).json({ message: "Product deleted" });
  } catch (error) {
    next(error);
  }
};
