import { Router, type NextFunction, type Request, type Response } from "express";
import { getAuthenticatedUser, isAdmin } from "@/lib/auth";
import { MAX_IMAGE_BYTES, uploadProductImageBuffer } from "@/lib/storage";
import { requireAuth } from "@/middlewares/auth";
import {
  ProductCreateDTOSchema,
  ProductQuerySchema,
  ProductUpdateDTOSchema,
  UploadImageSchema,
} from "./product.schema";
import {
  createProductRecord,
  deleteProductRecord,
  getProductDetailsRecord,
  listProducts,
  updateProductRecord,
} from "./product.service";
import { serializeProduct } from "./serialize";

const getProducts = async (req: Request, res: Response, next: NextFunction) => {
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

const getProductDetails = async (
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
    });
  } catch (err) {
    next(err);
  }
};

const createProduct = async (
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

    return res.status(201).json(serializeProduct(result.product));
  } catch (err) {
    next(err);
  }
};

const updateProduct = async (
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

    return res.status(200).json({ data: serializeProduct(result.product) });
  } catch (error) {
    next(error);
  }
};

const deleteProduct = async (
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

    return res.status(200).json({ message: "Product deleted" });
  } catch (error) {
    next(error);
  }
};

const uploadProductImage = async (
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

    const parsed = UploadImageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.message });
    }

    const cleanBase64 = parsed.data.dataBase64.replace(
      /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
      "",
    );
    const buffer = Buffer.from(cleanBase64, "base64");

    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      return res
        .status(400)
        .json({ message: "Image must be between 1 byte and 5MB." });
    }

    const uploaded = await uploadProductImageBuffer({
      buffer,
      contentType: parsed.data.contentType,
    });

    return res.status(201).json(uploaded);
  } catch (error) {
    next(error);
  }
};

export const productRouter = Router();

productRouter.get("/products", getProducts);
productRouter.post("/products/upload-image", requireAuth, uploadProductImage);
productRouter.post("/products", requireAuth, createProduct);
productRouter.get("/products/:id", getProductDetails);
productRouter.put("/products/:id", requireAuth, updateProduct);
productRouter.delete("/products/:id", requireAuth, deleteProduct);
