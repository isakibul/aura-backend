import { Router } from "express";
import { requireAuth } from "@/middlewares/auth";
import {
  createProduct,
  deleteProduct,
  getProductDetails,
  getProducts,
  updateProduct,
  uploadProductImage,
} from "./controllers";

export const productRouter = Router();

productRouter.get("/products", getProducts);
productRouter.post("/products/upload-image", requireAuth, uploadProductImage);
productRouter.post("/products", requireAuth, createProduct);
productRouter.get("/products/:id", getProductDetails);
productRouter.put("/products/:id", requireAuth, updateProduct);
productRouter.delete("/products/:id", requireAuth, deleteProduct);
