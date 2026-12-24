import type { NextFunction, Request, Response } from "express";
import { ProductQuerySchema } from "../product.schema";
import {
  getProductDetailsRecord,
  listProducts,
  serializeProduct,
} from "../product.service";

export const getProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const parsedQuery = ProductQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      return res.status(400).json({ errors: parsedQuery.error.message });
    }

    const { products, meta } = await listProducts(parsedQuery.data);

    return res.json({
      data: products.map(serializeProduct),
      meta,
    });
  } catch (err) {
    next(err);
  }
};

export const getProductDetails = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const result = await getProductDetailsRecord(req.params.id);
    if (result.status === "not_found") {
      return res.status(404).json({ message: "Product not found" });
    }

    return res.status(200).json({
      ...serializeProduct(result.product),
      stock: result.stock,
      stockStatus: result.stockStatus,
      relatedProducts: result.relatedProducts,
    });
  } catch (err) {
    next(err);
  }
};
