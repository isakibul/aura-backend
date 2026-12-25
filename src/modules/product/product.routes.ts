import { Router } from "express";
import { optionalAuth, requireAuth } from "@/middlewares/auth";
import {
  createProduct,
  deleteProduct,
  getProductDetails,
  getProducts,
  updateProduct,
  uploadProductImage,
} from "./controllers";

export const productRouter = Router();

productRouter.get("/products", optionalAuth, getProducts);
productRouter.post("/products/upload-image", requireAuth, uploadProductImage);
productRouter.post("/products", requireAuth, createProduct);
productRouter.get("/products/:id", optionalAuth, getProductDetails);
productRouter.put("/products/:id", requireAuth, updateProduct);
productRouter.delete("/products/:id", requireAuth, deleteProduct);
